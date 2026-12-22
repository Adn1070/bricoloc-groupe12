import { useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    FlatList,
    Image,
    TouchableOpacity,
    Keyboard,
    Linking,
    Animated,
    StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { trouverQuartier } from '../data/quartiers';
import { nombreCandidatures } from '../data/missions';
import { distanceKm, formaterDistance } from '../utils/distance';
import { normaliser } from '../utils/texte';
import { useMissions } from '../missions';
import Badge from '../components/badge';
import PanneauBas from '../components/panneau-bas';
import Coeur from '../components/coeur';
import NoteClient from '../components/note-client';
import Avatar from '../components/avatar';
import PastilleMode from '../components/pastille-mode';
import { BLANC, FONTS, JOUR, STATUTS_COULEURS, TYPO, useTheme } from '../theme';
import { useUtilisateur } from '../utilisateur';

// Tris proposés dans le panneau "sliders"
const TRIS = [
    { key: 'proches', label: 'Plus proches' },
    { key: 'recentes', label: 'Récentes' },
    { key: 'prix_croissant', label: 'Prix croissant' },
    { key: 'prix_decroissant', label: 'Prix décroissant' },
];

// Rayons proposés (null = toute la ville)
const RAYONS = [
    { valeur: 1, label: '1 km' },
    { valeur: 3, label: '3 km' },
    { valeur: 5, label: '5 km' },
    { valeur: 10, label: '10 km' },
    { valeur: null, label: 'Toute la ville' },
];

// Tranches de prix du menu "Prix"
const PRIX = [
    { key: 'tous', label: 'Tous les prix', test: () => true },
    { key: 'moins_20', label: 'Moins de 20 €', test: (p) => p < 20 },
    { key: '20_50', label: '20 à 50 €', test: (p) => p >= 20 && p <= 50 },
    { key: 'plus_50', label: 'Plus de 50 €', test: (p) => p > 50 },
];

// Seules les missions encore ouvertes apparaissent à l'accueil
const STATUTS_OUVERTS = ['publiee', 'en_candidature'];

// Apparition discrète d'une carte : fondu + léger glissement vers le haut (250 ms)
function Apparition({ children }) {
    const [progression] = useState(() => new Animated.Value(0));

    useEffect(() => {
        Animated.timing(progression, { toValue: 1, duration: 250, useNativeDriver: true }).start();
    }, [progression]);

    const translateY = progression.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
    return <Animated.View style={{ opacity: progression, transform: [{ translateY }] }}>{children}</Animated.View>;
}

// onOuvrirProfil : l'avatar en haut à droite ouvre l'onglet Profil
export default function HomeScreen({ missions = [], onSelectMission, onOuvrirProfil }) {
    // Tirer la liste vers le bas recharge les missions depuis le serveur
    const { rechargerMissions, chargementMissions, estFavori, basculerFavori: basculerFavoriMission } = useMissions();
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { utilisateur, roleActif } = useUtilisateur();
    const [recherche, setRecherche] = useState('');
    const [tri, setTri] = useState('recentes');
    const [position, setPosition] = useState(null);
    const [permissionRefusee, setPermissionRefusee] = useState(false);
    // Filtres : zone ('tous' | 'quartier' | 'rayon'), rayon en km et tranche de prix
    const [zone, setZone] = useState('tous');
    const [rayon, setRayon] = useState(5);
    const [prix, setPrix] = useState('tous');
    // Panneaux et menus ouverts
    const [panneauTri, setPanneauTri] = useState(false);
    const [menuPrix, setMenuPrix] = useState(false);
    const [aideRayon, setAideRayon] = useState(false);

    // Prénom = premier mot du nom ; zone choisie dans le profil ("Ma zone")
    const prenom = (utilisateur?.nom ?? '').trim().split(' ')[0];
    const monQuartier = utilisateur.quartier;
    // Point de référence des distances : ma position, sinon (localisation refusée) ma zone
    const reference =
        position ??
        (permissionRefusee && utilisateur.latitude != null
            ? { latitude: utilisateur.latitude, longitude: utilisateur.longitude }
            : null);

    // Localisation automatique, une seule fois à l'ouverture de l'écran
    useEffect(() => {
        let ecranOuvert = true;
        let premierePosition = true;

        // Garde la position et, la première fois, trie par "Plus proches"
        const enregistrerPosition = (coords) => {
            if (!ecranOuvert) return;
            setPosition({ latitude: coords.latitude, longitude: coords.longitude });
            if (premierePosition) {
                premierePosition = false;
                setTri('proches');
            }
        };

        const localiser = async () => {
            // try/catch : une erreur de localisation ne doit jamais planter l'app
            try {
                const { status } = await Location.requestForegroundPermissionsAsync();
                if (status !== 'granted') {
                    // Permission refusée : l'app marche simplement sans distances
                    if (ecranOuvert) setPermissionRefusee(true);
                    return;
                }

                // Dernière position connue : rapide, pour afficher tout de suite
                const derniere = await Location.getLastKnownPositionAsync();
                if (derniere) enregistrerPosition(derniere.coords);

                // Position actuelle, plus précise (à ~100 m près)
                const actuelle = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced,
                });
                enregistrerPosition(actuelle.coords);
            } catch (erreur) {
                console.log('Localisation indisponible :', erreur);
            }
        };

        localiser();

        // Si on quitte l'écran avant la fin, on ne met plus l'état à jour
        return () => {
            ecranOuvert = false;
        };
    }, []);

    // Ajoute à chaque mission sa distance (null si position ou quartier inconnu)
    const missionsAvecDistance = missions.map((m) => {
        // Coordonnées précises de la mission si elles existent, sinon celles du quartier
        const coordsMission =
            m.latitude != null && m.longitude != null
                ? { latitude: m.latitude, longitude: m.longitude }
                : trouverQuartier(m.quartier);
        const distance =
            reference && coordsMission
                ? distanceKm(reference.latitude, reference.longitude, coordsMission.latitude, coordsMission.longitude)
                : null;
        return { ...m, distanceKm: distance };
    });

    // 1. Filtres : missions ouvertes, recherche, zone et prix
    const motCle = normaliser(recherche.trim());
    const tranchePrix = PRIX.find((p) => p.key === prix) ?? PRIX[0];
    const missionsFiltrees = missionsAvecDistance.filter((m) => {
        // Seulement les missions ouvertes
        if (!STATUTS_OUVERTS.includes(m.statut)) return false;
        // En mode bricoleur, on ne voit pas ses propres missions
        if (roleActif === 'bricoleur' && m.auteurId === 'moi') return false;
        // Recherche sans accents (titre, description, quartier)
        const texteMission = normaliser(`${m.titre} ${m.description || ''} ${m.quartier}`);
        if (!texteMission.includes(motCle)) return false;
        // Zone : mon quartier, ou dans le rayon choisi
        if (zone === 'quartier' && normaliser(m.quartier) !== normaliser(monQuartier)) return false;
        if (zone === 'rayon' && rayon !== null && (m.distanceKm === null || m.distanceKm > rayon)) return false;
        // Tranche de prix
        return tranchePrix.test(m.prix);
    });

    // 2. Tri sur une copie du tableau ("Récentes" garde l'ordre d'origine)
    const missionsAffichees = [...missionsFiltrees];
    if (tri === 'prix_croissant') {
        missionsAffichees.sort((a, b) => a.prix - b.prix);
    } else if (tri === 'prix_decroissant') {
        missionsAffichees.sort((a, b) => b.prix - a.prix);
    } else if (tri === 'proches') {
        // Les missions sans distance vont à la fin
        missionsAffichees.sort((a, b) => {
            if (a.distanceKm === null && b.distanceKm === null) return 0;
            if (a.distanceKm === null) return 1;
            if (b.distanceKm === null) return -1;
            return a.distanceKm - b.distanceKm;
        });
    }

    // "Plus proches" n'apparaît que si on a un point de référence
    const trisVisibles = reference ? TRIS : TRIS.filter((t) => t.key !== 'proches');

    // Textes du lieu et du rayon ("Ma position, 5 km" ou "Ixelles, 5 km")
    const texteRayon = rayon === null ? 'toute la ville' : `${rayon} km`;
    const texteLieu = `${position ? 'Ma position' : monQuartier}, ${texteRayon}`;

    // Avatar touché : petit choc puis onglet Profil
    const ouvrirProfil = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onOuvrirProfil?.();
    };

    // Cœur : mission gardée en favori (enregistré dans le téléphone)
    const basculerFavori = (mission) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        basculerFavoriMission(mission);
    };

    // Un filtre est-il actif ? (pour adapter le message quand la liste est vide)
    const filtreActif = recherche.trim() !== '' || zone !== 'tous' || prix !== 'tous';

    // Puces de zone : vibration de sélection, "Tous" remet aussi le prix à zéro
    const changerZone = (cle) => {
        Haptics.selectionAsync();
        setAideRayon(false);
        setMenuPrix(false);
        setZone(cle);
        if (cle === 'tous') setPrix('tous');
    };

    // Puce rayon : grisée sans position, un appui affiche une aide
    const appuyerRayon = () => {
        if (!reference) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            setAideRayon(true);
            return;
        }
        changerZone('rayon');
    };

    // Menu "Prix" : ouverture / choix d'une tranche
    const ouvrirMenuPrix = () => {
        Haptics.selectionAsync();
        setAideRayon(false);
        setMenuPrix(!menuPrix);
    };
    const choisirPrix = (cle) => {
        Haptics.selectionAsync();
        setPrix(cle);
        setMenuPrix(false);
    };

    // Tri choisi dans le panneau : vibration puis fermeture
    const changerTri = (cle) => {
        Haptics.selectionAsync();
        setTri(cle);
        setPanneauTri(false);
    };

    // Rayon choisi dans le panneau réglages : vibration (le panneau reste ouvert pour le tri)
    const changerRayon = (valeur) => {
        Haptics.selectionAsync();
        setRayon(valeur);
    };

    // Une puce de filtre (active en orange)
    const puce = (cle, label, actif, onPress, { grisee = false, chevron = false } = {}) => (
        <TouchableOpacity
            key={cle}
            onPress={onPress}
            style={[styles.puce, actif && styles.puceActive, grisee && styles.puceGrisee]}
            activeOpacity={0.85}
        >
            <Text style={[styles.puceTexte, actif && styles.puceTexteActif]}>{label}</Text>
            {chevron && <Feather name="chevron-down" size={14} color={actif ? BLANC : colors.texteSecondaire} />}
        </TouchableOpacity>
    );

    const prixLabel = prix === 'tous' ? 'Prix' : tranchePrix.label;

    const entete = (
        <View>
            {/* Salutation + bouton du panneau de tri */}
            <View style={styles.entete}>
                <Text style={styles.titre} numberOfLines={1} adjustsFontSizeToFit>Bonjour {prenom} !</Text>
                <TouchableOpacity style={styles.boutonRond} onPress={() => setPanneauTri(true)}>
                    <Feather name="sliders" size={19} color={colors.texte} />
                </TouchableOpacity>
                {/* Avatar : ouvre l'onglet Profil */}
                <TouchableOpacity onPress={ouvrirProfil} activeOpacity={0.85}>
                    <Avatar nom={utilisateur.nom} photo={utilisateur.photo} taille={44} />
                </TouchableOpacity>
            </View>

            {/* Mode actuel (bascule directe pour un compte « les deux ») */}
            <PastilleMode style={{ marginBottom: 8 }} />

            {/* Lieu et rayon (le rayon se choisit dans le panneau réglages) */}
            <View style={styles.lieuLigne}>
                <Feather name="map-pin" size={14} color={JOUR.terracotta} />
                <Text style={styles.lieuTexte} numberOfLines={2}>
                    Missions à faire autour de toi · <Text style={styles.lieuGras}>{texteLieu}</Text>
                </Text>
            </View>

            {/* Barre de recherche */}
            <View style={styles.recherche}>
                <Feather name="search" size={17} color={colors.texteDiscret} />
                <TextInput
                    style={styles.rechercheInput}
                    value={recherche}
                    onChangeText={setRecherche}
                    placeholder="Rechercher une mission, un quartier…"
                    placeholderTextColor={colors.texteDiscret}
                    autoCorrect={false}
                    // "Rechercher" ferme le clavier
                    returnKeyType="search"
                    onSubmitEditing={Keyboard.dismiss}
                />
                {recherche.length > 0 && (
                    <TouchableOpacity onPress={() => setRecherche('')} hitSlop={10}>
                        <Feather name="x" size={17} color={colors.texteDiscret} />
                    </TouchableOpacity>
                )}
            </View>

            {/* Permission refusée : lien discret vers les réglages de l'app */}
            {permissionRefusee && (
                <TouchableOpacity style={styles.localisation} onPress={() => Linking.openSettings()}>
                    <Feather name="map-pin" size={13} color={colors.texteDiscret} />
                    <Text style={styles.aideTexte}>
                        Active la localisation pour voir les missions proches de toi
                    </Text>
                </TouchableOpacity>
            )}

            {/* Puces de filtre */}
            <View style={styles.puces}>
                {puce('tous', 'Tous', zone === 'tous' && prix === 'tous', () => changerZone('tous'))}
                {puce('quartier', 'Mon quartier', zone === 'quartier', () => changerZone('quartier'))}
                {puce('rayon', rayon === null ? 'Toute la ville' : `< ${rayon} km`, zone === 'rayon', appuyerRayon, {
                    grisee: !reference,
                })}
                {puce('prix', prixLabel, prix !== 'tous', ouvrirMenuPrix, { chevron: true })}
            </View>

            {/* Aide quand la puce rayon est grisée */}
            {aideRayon && (
                <Text style={[styles.aideTexte, styles.aideRayon]}>
                    Active la localisation pour filtrer les missions par distance.
                </Text>
            )}

            {/* Petit menu des tranches de prix */}
            {menuPrix && (
                <View style={styles.menuPrix}>
                    {PRIX.map((p) => (
                        <TouchableOpacity key={p.key} style={styles.menuLigne} onPress={() => choisirPrix(p.key)}>
                            <Text style={[styles.menuTexte, prix === p.key && styles.menuTexteActif]}>{p.label}</Text>
                            {prix === p.key && <Feather name="check" size={16} color={JOUR.terracotta} />}
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );

    // Carte de mission en ligne : photo à gauche, infos à droite
    const renderItem = ({ item }) => {
        const favori = estFavori(item);
        // Nombre de candidatures (compté par le serveur) et ma propre candidature éventuelle
        const nbCandidatures = nombreCandidatures(item);
        const dejaCandidate = item.candidatures.some((c) => c.bricoleur.id === 'moi');

        return (
            <Apparition>
                <TouchableOpacity style={styles.carte} activeOpacity={0.9} onPress={() => onSelectMission(item)}>
                    <View style={styles.photoZone}>
                        {item.photo ? (
                            <Image source={{ uri: item.photo }} style={styles.photo} />
                        ) : (
                            <Feather name="image" size={26} color={colors.placeholderIcone} />
                        )}
                    </View>

                    <View style={styles.corps}>
                        {/* Titre + cœur favori */}
                        <View style={styles.hautRow}>
                            <Text style={styles.missionTitre} numberOfLines={2}>{item.titre}</Text>
                            <TouchableOpacity onPress={() => basculerFavori(item)} hitSlop={10}>
                                <Coeur plein={favori} couleur={favori ? JOUR.terracotta : colors.texteDiscret} />
                            </TouchableOpacity>
                        </View>

                        {/* Quartier et distance si elle est connue */}
                        <View style={styles.lieuRow}>
                            <Feather name="map-pin" size={12} color={colors.texteDiscret} />
                            <Text style={styles.lieu} numberOfLines={1}>
                                {item.quartier}
                                {item.distanceKm !== null && ` · ${formaterDistance(item.distanceKm)}`}
                            </Text>
                        </View>

                        {/* Note du client (pas pour mes propres missions) */}
                        {item.auteurId !== 'moi' && <NoteClient client={item.client} />}

                        {/* Prix + badge (candidatures, sinon statut) */}
                        <View style={styles.basRow}>
                            <Text style={styles.prix}>{item.prix} €</Text>
                            {dejaCandidate ? (
                                <Badge
                                    texte="Candidature envoyée"
                                    fond={STATUTS_COULEURS.acceptee.fond}
                                    couleur={STATUTS_COULEURS.acceptee.texte}
                                />
                            ) : nbCandidatures > 0 ? (
                                <Badge
                                    texte={`${nbCandidatures} candidature${nbCandidatures > 1 ? 's' : ''}`}
                                    fond={STATUTS_COULEURS.en_candidature.fond}
                                    couleur={STATUTS_COULEURS.en_candidature.texte}
                                />
                            ) : (
                                <Badge statut={item.statut} />
                            )}
                        </View>
                    </View>
                </TouchableOpacity>
            </Apparition>
        );
    };

    return (
        <View style={styles.liste}>
            <FlatList
                contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 96 }}
                data={missionsAffichees}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                ListHeaderComponent={entete}
                refreshing={!!chargementMissions}
                onRefresh={rechargerMissions}
                ListEmptyComponent={
                    // Aucune mission ne passe les filtres
                    <View style={styles.vide}>
                        <View style={styles.videIcone}>
                            <Feather name="search" size={26} color={JOUR.terracotta} />
                        </View>
                        <Text style={styles.videTitre}>
                            {filtreActif ? 'Aucune mission ne correspond' : 'Aucune mission pour le moment'}
                        </Text>
                        <Text style={styles.videTexte}>
                            {filtreActif
                                ? 'Essaie un autre filtre ou un rayon plus grand.'
                                : 'Tire la liste vers le bas pour actualiser. Tu seras prévenu des nouvelles missions.'}
                        </Text>
                    </View>
                }
                // Le clavier se ferme quand on fait glisser, les boutons restent cliquables
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
            />

            {/* Panneau réglages : rayon de recherche, puis tri */}
            <PanneauBas visible={panneauTri} onClose={() => setPanneauTri(false)}>
                <Text style={styles.sectionPanneau}>Rayon de recherche</Text>
                <View style={styles.puces}>
                    {RAYONS.map((r) => puce(r.label, r.label, rayon === r.valeur, () => changerRayon(r.valeur)))}
                </View>
                <Text style={styles.sectionPanneau}>Trier les missions</Text>
                {trisVisibles.map((t) => (
                    <TouchableOpacity key={t.key} style={styles.menuLigne} onPress={() => changerTri(t.key)}>
                        <Text style={[styles.menuTexte, tri === t.key && styles.menuTexteActif]}>{t.label}</Text>
                        {tri === t.key && <Feather name="check" size={18} color={JOUR.terracotta} />}
                    </TouchableOpacity>
                ))}
            </PanneauBas>
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    liste: { flex: 1, backgroundColor: colors.fond },
    // En-tête
    entete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    titre: { ...TYPO.h1, flex: 1, color: colors.texte },
    boutonRond: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        alignItems: 'center',
        justifyContent: 'center',
    },
    lieuLigne: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, marginBottom: 16 },
    lieuTexte: { ...TYPO.petit, flex: 1, color: colors.texteDiscret },
    lieuGras: { fontFamily: FONTS.bold, color: colors.texte },
    // Titres des sections du panneau réglages
    sectionPanneau: { ...TYPO.h3, color: colors.texte, marginBottom: 12 },
    // Recherche
    recherche: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 10,
        paddingHorizontal: 16,
        marginBottom: 12,
    },
    rechercheInput: { flex: 1, paddingVertical: 12, ...TYPO.texte, color: colors.texte },
    localisation: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -4, marginBottom: 12, paddingHorizontal: 4 },
    aideTexte: { flex: 1, ...TYPO.petit, color: colors.texteDiscret },
    aideRayon: { marginTop: -4, marginBottom: 12, paddingHorizontal: 4 },
    // Puces de filtre
    puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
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
    puceGrisee: { opacity: 0.45 },
    puceTexte: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire },
    puceTexteActif: { color: BLANC },
    // Menus (prix et tri)
    menuPrix: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 14,
        paddingHorizontal: 16,
        marginTop: -8,
        marginBottom: 16,
    },
    menuLigne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
    menuTexte: { ...TYPO.texte, color: colors.texte },
    menuTexteActif: { fontFamily: FONTS.semi, color: JOUR.terracotta },
    // Carte de mission en ligne
    carte: {
        flexDirection: 'row',
        gap: 12,
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.bordure,
        padding: 12,
        marginBottom: 12,
    },
    photoZone: {
        width: 84,
        height: 84,
        borderRadius: 10,
        overflow: 'hidden',
        backgroundColor: colors.placeholder,
        alignItems: 'center',
        justifyContent: 'center',
    },
    photo: { width: '100%', height: '100%' },
    corps: { flex: 1, justifyContent: 'space-between' },
    hautRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    missionTitre: { ...TYPO.h3, flex: 1, lineHeight: 21, color: colors.texte },
    lieuRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
    lieu: { ...TYPO.petit, flex: 1, color: colors.texteDiscret },
    basRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
    prix: { fontFamily: FONTS.bold, fontSize: 18, color: colors.texte },
    // État vide
    vide: { alignItems: 'center', paddingHorizontal: 24, marginTop: 32 },
    videIcone: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: colors.terracottaPale,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    videTitre: { ...TYPO.h3, color: colors.texte, textAlign: 'center' },
    videTexte: { ...TYPO.petit, color: colors.texteSecondaire, textAlign: 'center', marginTop: 4 },
});
