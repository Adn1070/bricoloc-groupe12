import { useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Badge from '../components/badge';
import MiniCarteMission from '../components/mini-carte-mission';
import { TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';

// Onglet "Mes missions" (version simple, sera complétée plus tard) :
// les missions que j'ai publiées, pour retrouver leurs candidatures ou leur suivi
export default function MesMissionsScreen({ nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { missions } = useMissions();
    const mesMissions = missions.filter((m) => m.auteurId === 'moi');

    // Mission encore ouverte : détail (candidatures) ; sinon : suivi
    const ouvrirMission = (mission) => {
        nav.ouvrir(mission.etape === 'publiee' ? 'detail' : 'suivi', { missionId: mission.id });
    };

    return (
        <FlatList
            style={styles.container}
            contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 24 }}
            data={mesMissions}
            keyExtractor={(m) => m.id}
            ListHeaderComponent={<Text style={styles.titre}>Mes missions</Text>}
            renderItem={({ item }) => (
                <TouchableOpacity onPress={() => ouvrirMission(item)} activeOpacity={0.85} style={styles.ligne}>
                    <MiniCarteMission mission={item} ligne={`${item.candidatures.length} candidature(s)`} />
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
