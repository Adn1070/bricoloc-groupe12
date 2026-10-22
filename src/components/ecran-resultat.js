import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { JOUR, TYPO, useTheme } from '../theme';

// Grand cercle vert clair avec une coche verte (écrans de succès)
export function CercleSucces() {
    return (
        <View style={styles.cercle}>
            <Feather name="check" size={48} color={JOUR.vert} />
        </View>
    );
}

// Écran de résultat centré : visuel, titre h1, texte, puis les boutons (children) en bas
export default function EcranResultat({ visuel, titre, texte, children }) {
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    return (
        <View style={[styles.container, { backgroundColor: colors.fond, paddingTop: insets.top + 24 }]}>
            <View style={styles.centre}>
                {visuel}
                <Text style={[styles.titre, { color: colors.texte }]}>{titre}</Text>
                {texte && <Text style={[styles.texte, { color: colors.texteSecondaire }]}>{texte}</Text>}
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
        backgroundColor: '#E3EEE2',
        alignItems: 'center',
        justifyContent: 'center',
    },
    titre: { ...TYPO.h1, textAlign: 'center', marginTop: 24 },
    texte: { ...TYPO.texte, lineHeight: 21, textAlign: 'center', marginTop: 8 },
    boutons: { gap: 12 },
});
