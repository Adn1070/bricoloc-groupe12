import { useMemo, useState } from 'react';
import { View, Text, Image, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Badge from '../components/badge';
import Segments from '../components/segments';
import { FONTS, JOUR, STATUTS_COULEURS, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { useUtilisateur } from '../utilisateur';

// Segments selon le mode
const SEGMENTS_CLIENT = [
    { key: 'en_cours', label: 'En cours' },
    { key: 'terminees', label: 'Terminées' },
];
const SEGMENTS_BRICOLEUR = [
    { key: 'candidatures', label: 'Mes candidatures' },
    { key: 'services', label: 'Missions acceptées' },
];

// État vide de chaque segment : icône et phrase
const VIDES = {
    en_cours: { icone: 'clipboard', texte: "Tu n'as pas de mission en cours." },
    terminees: { icone: 'check-circle', texte: 'Tes missions terminées apparaîtront ici.' },
    candidatures: { icone: 'send', texte: "Tu n'as encore candidaté à aucune mission." },
    services: { icone: 'tool', texte: 'Les missions où tu es accepté apparaîtront ici.' },
};

// Badge d'une candidature (en attente / acceptée / refusée)
const BADGES_CANDIDATURE = {
    en_attente: { libelle: 'En attente', couleurs: STATUTS_COULEURS.en_candidature },
    acceptee: { libelle: 'Acceptée', couleurs: STATUTS_COULEURS.acceptee },
    refusee: { libelle: 'Refusée', couleurs: STATUTS_COULEURS.refusee },
};

// Onglet "Mes missions" : mes missions publiées (client) ou mes candidatures et services (bricoleur)
export default function MesMissionsScreen({ nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { missions } = useMissions();
    const { roleActif } = useUtilisateur();
    const modeBricoleur = roleActif === 'bricoleur';
    const [segmentClient, setSegmentClient] = useState('en_cours');
    const [segmentBricoleur, setSegmentBricoleur] = useState('candidatures');
    const segment = modeBricoleur ? segmentBricoleur : segmentClient;

    // Missions du segment choisi
    const liste = missions.filter((m) => {
        if (segment === 'candidatures') return m.candidatures.some((c) => c.bricoleur.id === 'moi');
        if (segment === 'services') return m.bricoleurAccepte?.id === 'moi';
        if (m.auteurId !== 'moi') return false;
        return segment === 'terminees' ? m.etape === 'terminee' : m.etape !== 'terminee';
    });

    // Écran adapté à l'avancement de la mission
    const ouvrirMission = (m) => {
        const suisAccepte = m.bricoleurAccepte?.id === 'moi';
        let ecran;
        if (m.etape === 'publiee' || (modeBricoleur && !suisAccepte)) {
            ecran = 'detail'; // mission ouverte (ou candidature refusée)
        } else if (['acceptee', 'rdv_fixe', 'en_cours'].includes(m.etape)) {
            ecran = 'suivi';
        } else if (modeBricoleur) {
            // Paiement reçu une fois payé, sinon on attend la validation du client
            ecran = m.etape === 'terminee' ? 'paiement-recu' : 'mission-realisee';
        } else {
            // Client : payer si besoin, sinon le suivi (mission déjà payée)
            ecran = m.etape === 'attente_paiement' ? 'paiement' : 'suivi';
        }
        nav.ouvrir(ecran, { missionId: m.id });
    };

    // Badge d'une ligne : ma candidature (Mes candidatures), sinon le statut de la mission
    const badge = (m) => {
        if (segment === 'candidatures') {
            const candidature = m.candidatures.find((c) => c.bricoleur.id === 'moi');
            const b = BADGES_CANDIDATURE[candidature?.statut] ?? BADGES_CANDIDATURE.en_attente;
            return <Badge texte={b.libelle} fond={b.couleurs.fond} couleur={b.couleurs.texte} />;
        }
        return <Badge statut={m.statut} />;
    };

    // Une ligne : photo, titre, quartier, prix, badge(s) et chevron
    const renderItem = ({ item }) => {
        const nbCandidatures = item.candidatures.length;
        const enAttente = !modeBricoleur && item.etape === 'publiee' && nbCandidatures > 0;
        return (
            <TouchableOpacity style={styles.ligne} onPress={() => ouvrirMission(item)} activeOpacity={0.85}>
                <View style={styles.photoZone}>
                    {item.photo ? (
                        <Image source={{ uri: item.photo }} style={styles.photo} />
                    ) : (
                        <Feather name="image" size={22} color={colors.placeholderIcone} />
                    )}
                </View>
                <View style={styles.corps}>
                    <Text style={styles.titreMission} numberOfLines={2}>{item.titre}</Text>
                    <View style={styles.lieuRow}>
                        <Feather name="map-pin" size={12} color={colors.texteDiscret} />
                        <Text style={styles.petit} numberOfLines={1}>{item.quartier}</Text>
                        <Text style={styles.prix}>{item.prix} €</Text>
                    </View>
                    <View style={styles.badges}>
                        {badge(item)}
                        {enAttente && (
                            <Text style={styles.petit}>
                                {nbCandidatures} candidature{nbCandidatures > 1 ? 's' : ''}
                            </Text>
                        )}
                    </View>
                </View>
                <Feather name="chevron-right" size={20} color={colors.texteDiscret} />
            </TouchableOpacity>
        );
    };

    const vide = VIDES[segment];

    return (
        <FlatList
            style={styles.container}
            contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 24 }}
            data={liste}
            keyExtractor={(m) => m.id}
            renderItem={renderItem}
            ListHeaderComponent={
                <View>
                    <Text style={styles.titre}>{modeBricoleur ? 'Mes travaux' : 'Mes missions'}</Text>
                    {/* Segments selon le mode */}
                    {modeBricoleur ? (
                        <Segments options={SEGMENTS_BRICOLEUR} valeur={segmentBricoleur} onChange={setSegmentBricoleur} style={styles.segments} />
                    ) : (
                        <Segments options={SEGMENTS_CLIENT} valeur={segmentClient} onChange={setSegmentClient} style={styles.segments} />
                    )}
                </View>
            }
            ListEmptyComponent={
                // État vide du segment
                <View style={styles.vide}>
                    <View style={styles.videIcone}>
                        <Feather name={vide.icone} size={26} color={JOUR.terracotta} />
                    </View>
                    <Text style={styles.videTexte}>{vide.texte}</Text>
                </View>
            }
            showsVerticalScrollIndicator={false}
        />
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    titre: { ...TYPO.h1, color: colors.texte },
    segments: { marginTop: 16, marginBottom: 16 },
    // Ligne de mission
    ligne: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 14,
        padding: 12,
        marginBottom: 12,
    },
    photoZone: {
        width: 64,
        height: 64,
        borderRadius: 10,
        overflow: 'hidden',
        backgroundColor: colors.placeholder,
        alignItems: 'center',
        justifyContent: 'center',
    },
    photo: { width: '100%', height: '100%' },
    corps: { flex: 1, gap: 4 },
    titreMission: { ...TYPO.h3, color: colors.texte },
    lieuRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    petit: { ...TYPO.petit, flexShrink: 1, color: colors.texteDiscret },
    prix: { fontFamily: FONTS.bold, fontSize: 14, color: colors.texte, marginLeft: 'auto' },
    badges: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
    // État vide
    vide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 48 },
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
});
