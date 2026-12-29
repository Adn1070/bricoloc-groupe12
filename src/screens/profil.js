import { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Switch, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../components/avatar';
import Badge from '../components/badge';
import Bouton from '../components/bouton';
import ChoixLieu from '../components/choix-lieu';
import FenetreConditions from '../components/conditions';
import Etoile from '../components/etoile';
import PanneauBas from '../components/panneau-bas';
import Segments from '../components/segments';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { AGE_BRICOLEUR } from '../data/config';
import { ROLE_LABELS, useUtilisateur } from '../utilisateur';
import { useMissions } from '../missions';
import { listeSupportApi } from '../services/api';
import { avisRecus, formaterNote, statistiques } from '../utils/activite';
import { ilYA } from '../utils/dates';
import { formaterPrix } from '../utils/prix';

// Les deux modes proposés aux comptes "client et bricoleur"
const MODES = [
    { key: 'client', label: 'Mode client' },
    { key: 'bricoleur', label: 'Mode bricoleur' },
];

// Onglets du profil
const ONGLETS = [
    { key: 'infos', label: 'Infos' },
    { key: 'avis', label: 'Avis' },
];

// Les 3 rôles du panneau "Mon rôle"
const ROLES = [
    { key: 'client', icone: 'user', titre: 'Client', description: 'Je publie des missions' },
    { key: 'bricoleur', icone: 'tool', titre: 'Bricoleur', description: `Je réalise des missions (dès ${AGE_BRICOLEUR} ans)` },
    { key: 'les_deux', icone: 'users', titre: 'Les deux', description: `Je fais les deux (dès ${AGE_BRICOLEUR} ans)` },
];

// Filtres des avis par note
const FILTRES = ['tous', 5, 4, 3, 2, 1];

// Options du sélecteur de photo : recadrage carré, qualité 0.7
const OPTIONS_PHOTO = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 };

// Petite pause pour laisser le panneau se fermer avant d'ouvrir l'appareil photo (iOS)
const attendre = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function ProfilScreen({ notificationsOn, onChangeNotifications, nav }) {
    const { colors, isDark, basculer } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    // Utilisateur connecté, mode actif, modification du profil et déconnexion
    const { utilisateur, jeton, roleActif, changerRole, modifierProfil, deconnecter } = useUtilisateur();
    const { missions } = useMissions();
    // Note, avis, missions et gains calculés à partir des missions (voir utils/activite.js)
    const stats = statistiques(missions);
    const avis = avisRecus(missions);

    const [onglet, setOnglet] = useState('infos');
    // Fenêtre des textes légaux : lequel, et ouverte ou non
    const [documentLegal, setDocumentLegal] = useState('cgu');
    const [voirDocument, setVoirDocument] = useState(false);
    const ouvrirDocument = (type) => {
        setDocumentLegal(type);
        setVoirDocument(true);
    };
    // Réponses du support pas encore lues, affichées sur la ligne « Aide et support »
    const [reponses, setReponses] = useState(0);
    useEffect(() => {
        let actif = true;
        listeSupportApi(jeton)
            .then((liste) => actif && setReponses(liste.filter((d) => d.nouvelle).length))
            .catch(() => {}); // pas de réseau : pas d'indication, ce n'est pas grave
        return () => {
            actif = false;
        };
    }, [jeton]);
    const [filtre, setFiltre] = useState('tous');
    // Panneaux ouverts
    const [panneauPhoto, setPanneauPhoto] = useState(false);
    const [panneauRole, setPanneauRole] = useState(false);
    const [carteZone, setCarteZone] = useState(false);
    // Petit message de confirmation en bas de l'écran
    const [message, setMessage] = useState(null);
    const minuteurMessage = useRef(null);

    // Affiche le message de confirmation pendant 2,5 s
    const confirmer = (texte) => {
        clearTimeout(minuteurMessage.current);
        setMessage(texte);
        minuteurMessage.current = setTimeout(() => setMessage(null), 2500);
    };

    const changerTheme = () => {
        // Petit choc au passage jour / nuit
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        basculer();
    };

    const changerNotifications = (actif) => {
        // Petit choc au changement
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onChangeNotifications(actif);
    };

    // Photo de profil : appareil photo ou galerie (expo-image-picker)
    const choisirPhoto = async (source) => {
        setPanneauPhoto(false);
        await attendre(400);
        try {
            let resultat;
            if (source === 'camera') {
                const { granted } = await ImagePicker.requestCameraPermissionsAsync();
                if (!granted) {
                    Alert.alert('Appareil photo', "Autorise l'appareil photo dans les réglages pour prendre une photo.");
                    return;
                }
                resultat = await ImagePicker.launchCameraAsync(OPTIONS_PHOTO);
            } else {
                resultat = await ImagePicker.launchImageLibraryAsync(OPTIONS_PHOTO);
            }
            if (resultat.canceled) return;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            // Photo envoyée au serveur (profil.php), réduite à 600 px
            if (await modifierProfil({ photo: resultat.assets[0].uri })) confirmer('Photo de profil mise à jour');
        } catch (erreur) {
            // Par exemple : pas d'appareil photo sur le simulateur
            console.log('Photo indisponible :', erreur);
            Alert.alert('Photo indisponible', "Impossible d'ouvrir l'appareil photo sur cet appareil.");
        }
    };

    const supprimerPhoto = async () => {
        setPanneauPhoto(false);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (await modifierProfil({ photo: null })) confirmer('Photo supprimée');
    };

    // Zone choisie sur la carte : quartier et coordonnées enregistrés
    const changerZone = async ({ quartier, latitude, longitude }) => {
        if (await modifierProfil({ quartier, latitude, longitude })) confirmer(`Zone mise à jour : ${quartier}`);
    };

    // Rôle choisi dans le panneau (le mode actif s'adapte dans utilisateur.js)
    const choisirRole = async (cle) => {
        setPanneauRole(false);
        if (cle === utilisateur.role) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (await modifierProfil({ role: cle })) confirmer(`Rôle mis à jour : ${ROLE_LABELS[cle]}`);
    };

    // Une ligne de carte : icône, libellé, puis une valeur ou un chevron (ou un élément à droite)
    const ligne = ({ icone, label, valeur, droite, onPress, derniere = false }) => {
        const Conteneur = onPress ? TouchableOpacity : View;
        return (
            <Conteneur style={[styles.ligne, !derniere && styles.ligneBordure]} onPress={onPress} activeOpacity={0.85}>
                <Feather name={icone} size={18} color={JOUR.terracotta} />
                <Text style={styles.ligneLabel}>{label}</Text>
                {valeur && (
                    <Text style={styles.ligneValeur} numberOfLines={1}>
                        {valeur}
                    </Text>
                )}
                {droite}
                {onPress && <Feather name="chevron-right" size={18} color={colors.texteDiscret} />}
            </Conteneur>
        );
    };

    // Statistiques en 3 cartes
    const statsCartes = [
        { label: 'Missions réalisées', valeur: String(stats.realisees) },
        { label: 'Missions publiées', valeur: String(stats.publiees) },
        { label: 'Gains', valeur: formaterPrix(stats.gains) },
    ];

    // Avis : nombre par note (de 5 à 1) et liste filtrée
    const repartition = [5, 4, 3, 2, 1].map((n) => ({ n, nb: avis.filter((a) => a.note === n).length }));
    const avisFiltres = filtre === 'tous' ? avis : avis.filter((a) => a.note === filtre);
    const roleCourt = ROLES.find((r) => r.key === utilisateur.role)?.titre;

    // Rangée de 5 étoiles
    const etoiles = (note, taille) => (
        <View style={styles.etoiles}>
            {[1, 2, 3, 4, 5].map((v) => (
                <Etoile key={v} pleine={v <= Math.round(note)} couleurVide={colors.texteDiscret} taille={taille} />
            ))}
        </View>
    );

    const ongletInfos = (
        <View>
            {/* Rangée de 3 statistiques */}
            <View style={styles.stats}>
                {statsCartes.map((s) => (
                    <View key={s.label} style={styles.stat}>
                        <Text style={styles.statValeur} numberOfLines={1} adjustsFontSizeToFit>
                            {s.valeur}
                        </Text>
                        <Text style={styles.statLabel} numberOfLines={2}>
                            {s.label}
                        </Text>
                    </View>
                ))}
            </View>

            {/* Sélecteur de mode, seulement pour les comptes "client et bricoleur" */}
            {utilisateur.role === 'les_deux' && (
                <Segments options={MODES} valeur={roleActif} onChange={changerRole} variante="orange" style={styles.segments} />
            )}

            {/* Mon activité */}
            <Text style={styles.sectionTitre}>Mon activité</Text>
            <View style={styles.carte}>
                {ligne({ icone: 'star', label: 'Mes évaluations', onPress: () => nav.ouvrir('evaluations') })}
                {ligne({ icone: 'heart', label: 'Mes bricoleurs favoris', onPress: () => nav.ouvrir('favoris') })}
                {ligne({
                    icone: 'credit-card',
                    label: 'Mes paiements',
                    onPress: () => nav.ouvrir('paiements'),
                    derniere: true,
                })}
            </View>

            {/* Mon compte : e-mail et mot de passe */}
            <Text style={styles.sectionTitre}>Mon compte</Text>
            <View style={styles.carte}>
                {ligne({ icone: 'lock', label: 'Mon compte', onPress: () => nav.ouvrir('mon-compte') })}
                {ligne({
                    icone: 'shield',
                    label: "Carte d'identité",
                    valeur: { verifiee: 'Vérifiée', refusee: 'Refusée', aucune: 'À faire' }[utilisateur.identite],
                    onPress: () => nav.ouvrir('carte-identite'),
                    derniere: true,
                })}
            </View>

            {/* Paramètres */}
            <Text style={styles.sectionTitre}>Paramètres</Text>
            <View style={styles.carte}>
                {ligne({ icone: 'map-pin', label: 'Ma zone', valeur: utilisateur.quartier, onPress: () => setCarteZone(true) })}
                {ligne({ icone: 'user', label: 'Mon rôle', valeur: roleCourt, onPress: () => setPanneauRole(true) })}
                {/* Activer / couper les notifications de l'app */}
                {ligne({
                    icone: 'bell',
                    label: 'Notifications',
                    droite: (
                        <Switch
                            value={notificationsOn}
                            onValueChange={changerNotifications}
                            trackColor={{ false: colors.bordure, true: JOUR.terracotta }}
                            thumbColor={BLANC}
                            ios_backgroundColor={colors.bordure}
                        />
                    ),
                })}
                {/* Seul endroit où l'on change le mode nuit */}
                {ligne({
                    icone: isDark ? 'moon' : 'sun',
                    label: 'Mode nuit',
                    derniere: true,
                    droite: (
                        <Switch
                            value={isDark}
                            onValueChange={changerTheme}
                            trackColor={{ false: colors.bordure, true: JOUR.terracotta }}
                            thumbColor={BLANC}
                            ios_backgroundColor={colors.bordure}
                        />
                    ),
                })}
            </View>

            {/* Questions fréquentes et contact avec l'équipe */}
            <Text style={styles.sectionTitre}>Aide</Text>
            <View style={styles.carte}>
                {ligne({
                    icone: 'help-circle',
                    label: 'Aide et support',
                    valeur: reponses > 0 ? `${reponses} réponse${reponses > 1 ? 's' : ''}` : undefined,
                    onPress: () => nav.ouvrir('aide'),
                    derniere: true,
                })}
            </View>

            {/* Informations légales : à retrouver à tout moment */}
            <Text style={styles.sectionTitre}>Informations légales</Text>
            <View style={styles.carte}>
                {ligne({ icone: 'file-text', label: 'Conditions générales', onPress: () => ouvrirDocument('cgu') })}
                {ligne({ icone: 'shield', label: 'Confidentialité et données', onPress: () => ouvrirDocument('confidentialite') })}
                {ligne({ icone: 'info', label: 'Mentions légales', onPress: () => ouvrirDocument('mentions'), derniere: true })}
            </View>

            {/* Déconnexion : bouton secondaire du design system */}
            <Bouton titre="Se déconnecter" icone="log-out" variante="secondaire" onPress={deconnecter} style={styles.deconnexion} />
            <FenetreConditions type={documentLegal} visible={voirDocument} onClose={() => setVoirDocument(false)} />
        </View>
    );

    const ongletAvis = (
        <View>
            {/* Résumé : note moyenne et barres de 5 à 1 étoile */}
            <View style={[styles.carte, styles.resume]}>
                <View style={styles.resumeNote}>
                    <Text style={styles.grandeNote}>{formaterNote(stats.note)}</Text>
                    {etoiles(stats.note, 14)}
                    <Text style={styles.petit}>{avis.length} avis</Text>
                </View>
                <View style={styles.barres}>
                    {repartition.map((r) => (
                        <View key={r.n} style={styles.barreLigne}>
                            <Text style={styles.barreChiffre}>{r.n}</Text>
                            <View style={styles.barreFond}>
                                {/* Longueur proportionnelle au nombre d'avis */}
                                <View
                                    style={[
                                        styles.barrePleine,
                                        { width: `${avis.length > 0 ? (r.nb / avis.length) * 100 : 0}%` },
                                    ]}
                                />
                            </View>
                            <Text style={styles.barreNb}>{r.nb}</Text>
                        </View>
                    ))}
                </View>
            </View>

            {/* Puces de filtre par note */}
            <View style={styles.puces}>
                {FILTRES.map((f) => {
                    const actif = filtre === f;
                    return (
                        <TouchableOpacity
                            key={f}
                            style={[styles.puce, actif && styles.puceActive]}
                            onPress={() => {
                                Haptics.selectionAsync();
                                setFiltre(f);
                            }}
                            activeOpacity={0.85}
                        >
                            <Text style={[styles.puceTexte, actif && { color: BLANC }]}>{f === 'tous' ? 'Tous' : f}</Text>
                            {f !== 'tous' && <Feather name="star" size={12} color={actif ? BLANC : JOUR.terracotta} />}
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* Liste des avis, ou état vide */}
            {avisFiltres.length === 0 ? (
                <View style={styles.vide}>
                    <View style={styles.videIcone}>
                        <Feather name="star" size={26} color={JOUR.terracotta} />
                    </View>
                    <Text style={styles.videTexte}>
                        {avis.length === 0 ? "Tu n'as pas encore reçu d'avis." : 'Aucun avis avec cette note.'}
                    </Text>
                </View>
            ) : (
                avisFiltres.map((a) => (
                    <View key={a.id} style={[styles.carte, styles.avis]}>
                        <View style={styles.avisHaut}>
                            <Avatar nom={a.auteur} taille={40} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.avisNom}>{a.auteur}</Text>
                                <View style={styles.avisLigne}>
                                    {etoiles(a.note, 13)}
                                    <Text style={styles.petit}>{ilYA(a.date)}</Text>
                                </View>
                            </View>
                        </View>
                        <Text style={styles.avisMission} numberOfLines={1}>
                            {a.titre}
                        </Text>
                        {a.commentaire ? <Text style={styles.avisTexte}>{a.commentaire}</Text> : null}
                    </View>
                ))
            )}
        </View>
    );

    return (
        <View style={styles.container}>
            <ScrollView
                contentContainerStyle={{ paddingTop: insets.top + 24, paddingHorizontal: 16, paddingBottom: 32 }}
                showsVerticalScrollIndicator={false}
            >
                {/* En-tête : avatar (avec bouton photo), nom, rôle et note moyenne */}
                <View style={styles.haut}>
                    <TouchableOpacity onPress={() => setPanneauPhoto(true)} activeOpacity={0.85}>
                        <Avatar nom={utilisateur.nom} photo={utilisateur.photo} taille={88} />
                        <View style={styles.camera}>
                            <Feather name="camera" size={14} color={BLANC} />
                        </View>
                    </TouchableOpacity>
                    <Text style={styles.nom}>{utilisateur.nom}</Text>
                    <Badge
                        texte={ROLE_LABELS[utilisateur.role]}
                        fond={colors.terracottaPale}
                        couleur={colors.terracottaTexte}
                        style={styles.badgeRole}
                    />
                    <View style={styles.note}>
                        {etoiles(stats.note, 16)}
                        <Text style={styles.noteTexte}>
                            {formaterNote(stats.note)} · {stats.nbAvis} avis
                        </Text>
                    </View>
                </View>

                {/* Onglets Infos / Avis */}
                <Segments options={ONGLETS} valeur={onglet} onChange={setOnglet} style={styles.onglets} />
                {onglet === 'infos' ? ongletInfos : ongletAvis}
            </ScrollView>

            {/* Message de confirmation */}
            {message && (
                <View style={styles.message} pointerEvents="none">
                    <Feather name="check-circle" size={16} color={colors.boutonTexte} />
                    <Text style={styles.messageTexte}>{message}</Text>
                </View>
            )}

            {/* Panneau de la photo de profil */}
            <PanneauBas visible={panneauPhoto} titre="Photo de profil" onClose={() => setPanneauPhoto(false)}>
                <TouchableOpacity style={styles.option} onPress={() => choisirPhoto('camera')}>
                    <Feather name="camera" size={20} color={colors.texte} />
                    <Text style={styles.optionTexte}>Prendre une photo</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.option} onPress={() => choisirPhoto('galerie')}>
                    <Feather name="image" size={20} color={colors.texte} />
                    <Text style={styles.optionTexte}>Choisir dans la galerie</Text>
                </TouchableOpacity>
                {utilisateur.photo && (
                    <TouchableOpacity style={styles.option} onPress={supprimerPhoto}>
                        <Feather name="trash-2" size={20} color={colors.rouge} />
                        <Text style={[styles.optionTexte, { color: colors.rouge }]}>Supprimer la photo</Text>
                    </TouchableOpacity>
                )}
            </PanneauBas>

            {/* Panneau du rôle */}
            <PanneauBas visible={panneauRole} titre="Mon rôle" onClose={() => setPanneauRole(false)}>
                {ROLES.map((r) => {
                    const actif = utilisateur.role === r.key;
                    return (
                        <TouchableOpacity
                            key={r.key}
                            style={[styles.role, actif && styles.roleActif]}
                            onPress={() => choisirRole(r.key)}
                            activeOpacity={0.85}
                        >
                            <View style={[styles.roleIcone, actif && { backgroundColor: colors.surface }]}>
                                <Feather name={r.icone} size={20} color={JOUR.terracotta} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.roleTitre}>{r.titre}</Text>
                                <Text style={styles.petit}>{r.description}</Text>
                            </View>
                            {actif && <Feather name="check" size={20} color={JOUR.terracotta} />}
                        </TouchableOpacity>
                    );
                })}
            </PanneauBas>

            {/* Carte pour choisir sa zone */}
            <ChoixLieu
                visible={carteZone}
                onClose={() => setCarteZone(false)}
                onConfirm={changerZone}
                positionInitiale={
                    utilisateur.latitude != null
                        ? { latitude: utilisateur.latitude, longitude: utilisateur.longitude }
                        : null
                }
            />
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    // En-tête
    haut: { alignItems: 'center' },
    camera: {
        position: 'absolute',
        right: 0,
        bottom: 0,
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: JOUR.terracotta,
        borderWidth: 2,
        borderColor: colors.fond,
        alignItems: 'center',
        justifyContent: 'center',
    },
    nom: { ...TYPO.h1, color: colors.texte, marginTop: 12, textAlign: 'center' },
    badgeRole: { alignSelf: 'center', marginTop: 8 },
    note: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
    etoiles: { flexDirection: 'row', gap: 2 },
    noteTexte: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire, marginLeft: 8 },
    onglets: { marginTop: 20 },
    // Statistiques
    stats: { flexDirection: 'row', gap: 8, marginTop: 16 },
    stat: {
        flex: 1,
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 6,
    },
    statValeur: { fontFamily: FONTS.bold, fontSize: 18, color: colors.texte },
    statLabel: { ...TYPO.petit, color: colors.texteDiscret, textAlign: 'center', marginTop: 2 },
    segments: { marginTop: 16 },
    // Cartes
    sectionTitre: { ...TYPO.h2, color: colors.texte, marginTop: 24, marginBottom: 8 },
    carte: {
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.bordure,
        paddingHorizontal: 16,
    },
    ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
    ligneBordure: { borderBottomWidth: 1, borderBottomColor: colors.bordure },
    ligneLabel: { flex: 1, ...TYPO.texte, color: colors.texteSecondaire },
    ligneValeur: { ...TYPO.texte, fontFamily: FONTS.bold, color: colors.texte, maxWidth: '45%' },
    deconnexion: { marginTop: 24 },
    petit: { ...TYPO.petit, color: colors.texteDiscret },
    // Onglet Avis : résumé
    resume: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16, marginTop: 16 },
    resumeNote: { alignItems: 'center', gap: 4 },
    grandeNote: { fontFamily: FONTS.titre, fontSize: 40, lineHeight: 48, color: colors.texte },
    barres: { flex: 1, gap: 6 },
    barreLigne: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    barreChiffre: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire, width: 10 },
    barreFond: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.placeholder, overflow: 'hidden' },
    barrePleine: { height: '100%', borderRadius: 4, backgroundColor: JOUR.terracotta },
    barreNb: { ...TYPO.petit, color: colors.texteDiscret, width: 18, textAlign: 'right' },
    // Puces de filtre
    puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16, marginBottom: 12 },
    puce: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 999,
    },
    puceActive: { backgroundColor: JOUR.terracotta, borderColor: JOUR.terracotta },
    puceTexte: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire },
    // Liste des avis
    avis: { paddingVertical: 14, marginBottom: 12 },
    avisHaut: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avisNom: { ...TYPO.h3, color: colors.texte },
    avisLigne: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
    avisMission: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 10 },
    avisTexte: { ...TYPO.texte, color: colors.texteSecondaire, marginTop: 4 },
    // État vide
    vide: { alignItems: 'center', paddingHorizontal: 24, marginTop: 24 },
    videIcone: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: colors.terracottaPale,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    videTexte: { ...TYPO.texte, color: colors.texteSecondaire, textAlign: 'center' },
    // Message de confirmation
    message: {
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.boutonFond,
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 16,
    },
    messageTexte: { flex: 1, ...TYPO.texte, fontFamily: FONTS.semi, color: colors.boutonTexte },
    // Panneaux
    option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
    optionTexte: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texte },
    role: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 14,
        padding: 12,
        marginBottom: 8,
    },
    roleActif: { borderColor: JOUR.terracotta, backgroundColor: colors.terracottaPale },
    roleIcone: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.terracottaPale,
        alignItems: 'center',
        justifyContent: 'center',
    },
    roleTitre: { ...TYPO.h3, color: colors.texte },
});
