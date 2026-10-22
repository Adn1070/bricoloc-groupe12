import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { JOUR, TYPO, useTheme } from '../theme';

// Grand cercle vert clair avec une icône verte (coche par défaut) pour les écrans de succès
export function CercleSucces({ icone = 'check' }) {
    const { colors } = useTheme();
    return (
        <View style={[styles.cercle, { backgroundColor: colors.vertPale }]}>
            <Feather name={icone} size={48} color={JOUR.vert} />
        </View>
    );
}

// Variante orange clair avec une icône orange (ex. "award")
export function CercleOrange({ icone }) {
    const { colors } = useTheme();
    return (
        <View style={[styles.cercle, { backgroundColor: colors.terracottaPale }]}>
            <Feather name={icone} size={48} color={JOUR.terracotta} />
        </View>
    );
}

// Écran de résultat centré : visuel, titre h1, texte, contenu optionnel, puis les boutons (children) en bas
export default function EcranResultat({ visuel, titre, texte, contenu, children }) {
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    return (
        <View style={[styles.container, { backgroundColor: colors.fond, paddingTop: insets.top + 24 }]}>
            <View style={styles.centre}>
                {visuel}
                <Text style={[styles.titre, { color: colors.texte }]}>{titre}</Text>
                {texte && <Text style={[styles.texte, { color: colors.texteSecondaire }]}>{texte}</Text>}
                {contenu}
            </View>
            <View style={styles.boutons}>{children}</View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 16, paddingBottom: 24 },
    centre: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
    cercle: {
        width: 112,
        height: 112,
        borderRadius: 56,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titre: { ...TYPO.h1, textAlign: 'center', marginTop: 24 },
    texte: { ...TYPO.texte, lineHeight: 21, textAlign: 'center', marginTop: 8 },
    boutons: { gap: 12 },
});
