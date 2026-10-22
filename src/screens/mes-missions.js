import { useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Badge from '../components/badge';
import MiniCarteMission from '../components/mini-carte-mission';
import { TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { useUtilisateur } from '../utilisateur';

// Onglet "Mes missions" (version simple, sera complétée plus tard) :
// mode client = les missions que j'ai publiées ; mode bricoleur = celles où j'ai candidaté
export default function MesMissionsScreen({ nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { missions } = useMissions();
    const { roleActif } = useUtilisateur();
    const modeBricoleur = roleActif === 'bricoleur';
    const mesMissions = missions.filter((m) =>
        modeBricoleur ? m.candidatures.some((c) => c.bricoleur.id === 'moi') : m.auteurId === 'moi'
    );

    // Écran à ouvrir selon l'avancement de la mission
    const ouvrirMission = (mission) => {
        const suisAccepte = mission.bricoleurAccepte?.id === 'moi';
        let ecran = 'suivi';
        if (mission.etape === 'publiee') ecran = 'detail';
        else if (modeBricoleur && !suisAccepte) ecran = 'detail'; // candidature refusée
        else if (modeBricoleur && mission.etape === 'terminee') ecran = 'paiement-recu';
        nav.ouvrir(ecran, { missionId: mission.id });
    };

    // Ligne sous le titre : nombre de candidatures (client) ou nom du client (bricoleur)
    const ligne = (m) => (modeBricoleur ? `Client : ${m.client?.nom}` : `${m.candidatures.length} candidature(s)`);

    return (
        <FlatList
            style={styles.container}
            contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 24 }}
            data={mesMissions}
            keyExtractor={(m) => m.id}
            ListHeaderComponent={<Text style={styles.titre}>Mes missions</Text>}
            renderItem={({ item }) => (
                <TouchableOpacity onPress={() => ouvrirMission(item)} activeOpacity={0.85} style={styles.ligne}>
                    <MiniCarteMission mission={item} ligne={ligne(item)} />
                    <Badge statut={item.statut} style={styles.badge} />
                </TouchableOpacity>
            )}
            ListEmptyComponent={
                // Aucune mission publiée
                <View style={styles.vide}>
                    <View style={styles.videIcone}>
                        <Feather name="clipboard" size={26} color={colors.terracotta} />
                    </View>
                    <Text style={styles.videTexte}>Tes missions apparaîtront ici</Text>
                </View>
            }
            showsVerticalScrollIndicator={false}
        />
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    titre: { ...TYPO.h1, color: colors.texte, marginBottom: 16 },
    ligne: { marginBottom: 12 },
    badge: { position: 'absolute', right: 12, bottom: 12 },
    vide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 48 },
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
