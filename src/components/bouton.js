import { useMemo } from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather, FontAwesome } from '@expo/vector-icons';
import { BLANC, JOUR, TYPO, useTheme } from '../theme';

// Bouton du design system : pleine largeur, hauteur 52, 4 variantes
// 'principal' (orange), 'secondaire' (contour orange), 'plein' (ardoise / clair la nuit), 'positif' (vert + WhatsApp)
export default function Bouton({ titre, onPress, variante = 'principal', icone, desactive = false, style }) {
    const { colors } = useTheme();
    const v = useMemo(() => variantes(colors)[variante] || variantes(colors).principal, [colors, variante]);

    return (
        <TouchableOpacity
            style={[styles.bouton, v.bouton, desactive && styles.desactive, style]}
            onPress={onPress}
            disabled={desactive}
            activeOpacity={0.85}
        >
            {/* Icône : WhatsApp pour la variante positive, sinon une icône Feather optionnelle */}
            {variante === 'positif' ? (
                <FontAwesome name="whatsapp" size={20} color={v.texte} />
            ) : (
                icone && <Feather name={icone} size={18} color={v.texte} />
            )}
            <Text style={[styles.texte, { color: v.texte }]}>{titre}</Text>
        </TouchableOpacity>
    );
}

const variantes = (colors) => ({
    principal: { bouton: { backgroundColor: JOUR.terracotta }, texte: BLANC },
    secondaire: {
        bouton: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: JOUR.terracotta },
        texte: JOUR.terracotta,
    },
    plein: { bouton: { backgroundColor: colors.boutonFond }, texte: colors.boutonTexte },
    positif: { bouton: { backgroundColor: JOUR.vert }, texte: BLANC },
});

const styles = StyleSheet.create({
    bouton: {
        alignSelf: 'stretch',
        height: 52,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 16,
    },
    desactive: { opacity: 0.5 },
    texte: TYPO.bouton,
});
