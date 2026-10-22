import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { TYPO, useTheme } from '../theme';

// En-tête d'écran : flèche retour (optionnelle) + titre en h1
export default function EnTete({ titre, onBack, style }) {
    const { colors } = useTheme();
    return (
        <View style={[styles.entete, style]}>
            {onBack && (
                <TouchableOpacity
                    style={[styles.retour, { backgroundColor: colors.surface, borderColor: colors.bordure }]}
                    onPress={onBack}
                    hitSlop={8}
                >
                    <Feather name="arrow-left" size={20} color={colors.texte} />
                </TouchableOpacity>
            )}
            <Text style={[styles.titre, { color: colors.texte }]} numberOfLines={1}>{titre}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    entete: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
    retour: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titre: { ...TYPO.h1, flex: 1 },
});
