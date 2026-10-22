import { useMemo } from 'react';
import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TYPO, useTheme } from '../theme';

// Panneau qui glisse depuis le bas (arrondi 20 en haut). Toucher le fond le ferme.
export default function PanneauBas({ visible, titre, onClose, children }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            {/* Fond assombri cliquable */}
            <Pressable style={styles.fond} onPress={onClose} />
            <View style={[styles.panneau, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
                <View style={styles.poignee} />
                {titre && <Text style={styles.titre}>{titre}</Text>}
                {children}
            </View>
        </Modal>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    fond: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
    panneau: {
        backgroundColor: colors.surface,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    poignee: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.bordure,
        marginBottom: 16,
    },
    titre: { ...TYPO.h2, color: colors.texte, marginBottom: 16 },
});
