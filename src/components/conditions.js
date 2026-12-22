import { useMemo } from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DOCUMENTS } from '../data/documents-legaux';
import { TYPO, useTheme } from '../theme';

// Fenêtre plein écran avec un texte légal.
// type : 'cgu' (conditions générales), 'confidentialite' ou 'mentions' (textes dans data/documents-legaux.js)
export default function FenetreConditions({ type = 'cgu', visible, onClose }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const document = DOCUMENTS[type];

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
                <View style={styles.entete}>
                    <Text style={styles.titre}>{document.titre}</Text>
                    <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Fermer">
                        <Feather name="x" size={24} color={colors.texte} />
                    </TouchableOpacity>
                </View>
                <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}>
                    <Text style={styles.version}>Version {document.version}</Text>
                    {document.sections.map((s) => (
                        <View key={s.titre} style={styles.section}>
                            <Text style={styles.sectionTitre}>{s.titre}</Text>
                            <Text style={styles.texte}>{s.texte}</Text>
                        </View>
                    ))}
                </ScrollView>
            </View>
        </Modal>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.fond },
        entete: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingBottom: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.bordure,
        },
        titre: { ...TYPO.h1, color: colors.texte },
        version: { ...TYPO.petit, color: colors.texteDiscret, marginBottom: 12 },
        section: { marginBottom: 18 },
        sectionTitre: { ...TYPO.h3, color: colors.texte, marginBottom: 6 },
        texte: { ...TYPO.texte, lineHeight: 21, color: colors.texteSecondaire },
    });
