import { useMemo } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../components/avatar';
import Badge from '../components/badge';
import Bouton from '../components/bouton';
import PastilleMode from '../components/pastille-mode';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { useUtilisateur } from '../utilisateur';
import { ecranDeMission, litigeOuvert, paiementReserve } from '../data/missions';

// Les 3 étapes expliquées au client
const ETAPES = [
    { icone: 'edit-3', titre: 'Publie ta mission', texte: 'Description, photos, prix proposé et quartier.' },
    { icone: 'users', titre: 'Choisis ton bricoleur', texte: 'Compare les candidatures, les avis et les disponibilités.' },
    { icone: 'check-circle', titre: 'Paie en sécurité', texte: "L'argent est réservé, puis versé quand tu confirmes le travail." },
];

// Écran d'accueil en MODE CLIENT : publier une mission et suivre les siennes.
// (En mode bricoleur, l'accueil est la liste des missions autour de soi : screens/accueil-bricoleur.js)
export default function AccueilClient({ nav, onPublier, onOuvrirProfil }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { utilisateur } = useUtilisateur();
    const { missions, rechargerMissions, chargementMissions } = useMissions();
    const prenom = (utilisateur?.nom ?? '').trim().split(' ')[0];

    // Mes missions pas encore terminées, les plus récentes d'abord
    const enCours = missions.filter((m) => m.auteurId === 'moi' && !['terminee', 'annulee'].includes(m.etape));

    // Écran adapté à l'avancement de la mission (comme dans Mes missions)
    const ouvrirMission = (m) => {
        Haptics.selectionAsync();
        nav.ouvrir(ecranDeMission(m, false), { missionId: m.id });
    };

    // Ce qui attend le client sur une mission (texte court sous le titre)
    const prochaineEtape = (m) => {
        const nb = m.candidatures.filter((c) => c.statut === 'en_attente').length;
        if (litigeOuvert(m)) return 'Problème signalé : décision en attente';
        if (m.etape === 'publiee') return nb > 0 ? `${nb} candidature${nb > 1 ? 's' : ''} à consulter` : 'En attente de candidatures';
        if (m.etape === 'acceptee') return `Fixe le rendez-vous avec ${m.bricoleurAccepte?.nom ?? 'le bricoleur'}`;
        if (m.etape === 'rdv_fixe' && !paiementReserve(m)) return 'Paiement à réserver';
        if (m.etape === 'attente_paiement') return 'Travail terminé : à vérifier et confirmer';
        return m.rendezVous ?? `Avec ${m.bricoleurAccepte?.nom ?? 'le bricoleur'}`;
    };

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 120 }}
            showsVerticalScrollIndicator={false}
            refreshControl={
                <RefreshControl
                    refreshing={Boolean(chargementMissions)}
                    onRefresh={rechargerMissions}
                    tintColor={JOUR.terracotta}
                    colors={[JOUR.terracotta]}
                />
            }
        >
            {/* En-tête : bonjour + avatar */}
            <View style={styles.entete}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.bonjour}>Bonjour {prenom} !</Text>
                    <Text style={styles.sousTitre}>Un petit travail à faire chez toi ?</Text>
                    <PastilleMode style={{ marginTop: 8 }} />
                </View>
                <TouchableOpacity onPress={onOuvrirProfil} accessibilityLabel="Profil">
                    <Avatar nom={utilisateur.nom} photo={utilisateur.photo} taille={44} />
                </TouchableOpacity>
            </View>

            {/* Grande carte orange : publier une mission */}
            <TouchableOpacity style={styles.carteOrange} onPress={onPublier} activeOpacity={0.9}>
                <View style={styles.icone}>
                    <Feather name="plus" size={26} color={JOUR.terracotta} />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.carteTitre}>Publier une mission</Text>
                    <Text style={styles.carteTexte}>Les bricoleurs de ton quartier te répondent.</Text>
                </View>
                <Feather name="chevron-right" size={22} color={BLANC} />
            </TouchableOpacity>

            {/* Mes missions en cours */}
            <View style={styles.sectionLigne}>
                <Text style={styles.section}>Mes missions en cours</Text>
                {enCours.length > 0 && (
                    <TouchableOpacity onPress={() => nav.changerOnglet('mes-missions')}>
                        <Text style={styles.lien}>Tout voir</Text>
                    </TouchableOpacity>
                )}
            </View>

            {enCours.length === 0 ? (
                <View style={styles.vide}>
                    <Feather name="clipboard" size={28} color={colors.placeholderIcone} />
                    <Text style={styles.videTexte}>{"Tu n'as pas encore de mission en cours."}</Text>
                    <Bouton titre="Publier ma première mission" variante="secondaire" compact onPress={onPublier} />
                </View>
            ) : (
                enCours.slice(0, 4).map((m) => (
                    <TouchableOpacity key={m.id} style={styles.ligne} onPress={() => ouvrirMission(m)} activeOpacity={0.85}>
                        <View style={styles.photoZone}>
                            {m.photo ? (
                                <Image source={{ uri: m.photo }} style={styles.photo} />
                            ) : (
                                <Feather name="image" size={20} color={colors.placeholderIcone} />
                            )}
                        </View>
                        <View style={{ flex: 1, gap: 4 }}>
                            <Text style={styles.titreMission} numberOfLines={1}>{m.titre}</Text>
                            <Text style={styles.petit} numberOfLines={1}>{prochaineEtape(m)}</Text>
                            {litigeOuvert(m) ? <Badge statut="refusee" texte="Litige" /> : <Badge statut={m.statut} />}
                        </View>
                        <Feather name="chevron-right" size={20} color={colors.texteDiscret} />
                    </TouchableOpacity>
                ))
            )}

            {/* Comment ça marche */}
            <Text style={[styles.section, { marginTop: 28 }]}>Comment ça marche</Text>
            {ETAPES.map((e, index) => (
                <View key={e.titre} style={styles.etape}>
                    <View style={styles.numero}>
                        <Text style={styles.numeroTexte}>{index + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.etapeTitre}>{e.titre}</Text>
                        <Text style={styles.petit}>{e.texte}</Text>
                    </View>
                    <Feather name={e.icone} size={18} color={JOUR.terracotta} />
                </View>
            ))}
            <Text style={styles.commission}>Commission de 15 % affichée avant le paiement.</Text>
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.fond },
        entete: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
        bonjour: { ...TYPO.h1, color: colors.texte },
        sousTitre: { ...TYPO.texte, color: colors.texteSecondaire, marginTop: 2 },
        // Carte « Publier »
        carteOrange: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            backgroundColor: JOUR.terracotta,
            borderRadius: 18,
            padding: 18,
        },
        icone: { width: 48, height: 48, borderRadius: 24, backgroundColor: BLANC, alignItems: 'center', justifyContent: 'center' },
        carteTitre: { ...TYPO.h3, color: BLANC },
        carteTexte: { ...TYPO.petit, color: BLANC, opacity: 0.9, marginTop: 2 },
        // Sections
        sectionLigne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 26, marginBottom: 10 },
        section: { ...TYPO.h2, color: colors.texte },
        lien: { ...TYPO.petit, fontFamily: FONTS.semi, color: JOUR.terracotta },
        // Lignes de mission
        ligne: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.bordure,
            borderRadius: 14,
            padding: 12,
            marginBottom: 10,
        },
        photoZone: {
            width: 56,
            height: 56,
            borderRadius: 10,
            overflow: 'hidden',
            backgroundColor: colors.placeholder,
            alignItems: 'center',
            justifyContent: 'center',
        },
        photo: { width: '100%', height: '100%' },
        titreMission: { ...TYPO.h3, color: colors.texte },
        petit: { ...TYPO.petit, color: colors.texteSecondaire },
        // État vide
        vide: {
            alignItems: 'center',
            gap: 10,
            paddingVertical: 22,
            borderRadius: 14,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.bordure,
        },
        videTexte: { ...TYPO.texte, color: colors.texteSecondaire },
        // Comment ça marche
        etape: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
        numero: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.terracottaPale, alignItems: 'center', justifyContent: 'center' },
        numeroTexte: { fontFamily: FONTS.bold, fontSize: 14, color: JOUR.terracotta },
        etapeTitre: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texte },
        commission: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 16 },
    });
