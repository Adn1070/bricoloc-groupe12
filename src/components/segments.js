import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';

// Sélecteur à segments (arrondi 10). variante 'plein' : segment actif ardoise (clair la nuit),
// variante 'orange' : segment actif orange. options = [{ key, label }]
export default function Segments({ options, valeur, onChange, variante = 'plein', style }) {
    const { colors } = useTheme();
    const fondActif = variante === 'orange' ? JOUR.terracotta : colors.boutonFond;
    const texteActif = variante === 'orange' ? BLANC : colors.boutonTexte;

    // Changement de segment : petit choc léger
    const choisir = (cle) => {
        if (cle === valeur) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onChange(cle);
    };

    return (
        <View style={[styles.segments, { backgroundColor: colors.surface, borderColor: colors.bordure }, style]}>
            {options.map((o) => {
                const actif = valeur === o.key;
                return (
                    <TouchableOpacity
                        key={o.key}
                        style={[styles.segment, actif && { backgroundColor: fondActif }]}
                        onPress={() => choisir(o.key)}
                        activeOpacity={0.85}
                    >
                        <Text
                            style={[styles.texte, { color: actif ? texteActif : colors.texteSecondaire }]}
                            numberOfLines={1}
                        >
                            {o.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    segments: { flexDirection: 'row', borderWidth: 1, borderRadius: 10, padding: 4 },
    segment: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 8 },
    texte: { ...TYPO.texte, fontFamily: FONTS.semi },
});
