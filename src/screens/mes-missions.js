import { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TYPO, useTheme } from '../theme';

// Onglet "Mes missions" provisoire : titre + état vide (sera complété plus tard)
export default function MesMissionsScreen() {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();

    return (
        <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
            <Text style={styles.titre}>Mes missions</Text>
            <View style={styles.vide}>
                <View style={styles.videIcone}>
                    <Feather name="clipboard" size={26} color={colors.terracotta} />
                </View>
                <Text style={styles.videTexte}>Tes missions apparaîtront ici</Text>
            </View>
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond, paddingHorizontal: 16 },
    titre: { ...TYPO.h1, color: colors.texte },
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
