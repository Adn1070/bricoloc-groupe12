import { View, Text, Image, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { TYPO, useTheme } from '../theme';

// Petite carte récapitulative d'une mission : photo, titre, quartier et une ligne en plus
export default function MiniCarteMission({ mission, ligne, style }) {
    const { colors } = useTheme();
    return (
        <View style={[styles.carte, { backgroundColor: colors.surface, borderColor: colors.bordure }, style]}>
            <View style={[styles.photoZone, { backgroundColor: colors.placeholder }]}>
                {mission.photo ? (
                    <Image source={{ uri: mission.photo }} style={styles.photo} />
                ) : (
                    <Feather name="image" size={22} color={colors.placeholderIcone} />
                )}
            </View>
            <View style={styles.corps}>
                <Text style={[styles.titre, { color: colors.texte }]} numberOfLines={2}>{mission.titre}</Text>
                <View style={styles.lieuRow}>
                    <Feather name="map-pin" size={12} color={colors.texteDiscret} />
                    <Text style={[styles.petit, { color: colors.texteDiscret }]}>{mission.quartier}</Text>
                </View>
                {ligne && <Text style={[styles.petit, { color: colors.texteSecondaire }]}>{ligne}</Text>}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    carte: { flexDirection: 'row', gap: 12, borderWidth: 1, borderRadius: 14, padding: 12 },
    photoZone: {
        width: 64,
        height: 64,
        borderRadius: 10,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    photo: { width: '100%', height: '100%' },
    corps: { flex: 1, justifyContent: 'center', gap: 4 },
    titre: TYPO.h3,
    lieuRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    petit: TYPO.petit,
});
