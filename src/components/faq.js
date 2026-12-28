import { useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FAQ } from '../data/faq';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';

// Questions fréquentes par thème : toucher une question ouvre sa réponse (une seule ouverte à la fois)
export function ListeFaq() {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const [ouverte, setOuverte] = useState(null);

    const basculer = (question) => {
        Haptics.selectionAsync();
        setOuverte(ouverte === question ? null : question);
    };

    return FAQ.map(({ theme, questions }) => (
        <View key={theme}>
            <Text style={styles.theme}>{theme}</Text>
            <View style={styles.carte}>
                {questions.map(({ q, r }, index) => (
                    <View key={q} style={index > 0 && styles.bordure}>
                        <TouchableOpacity
                            style={styles.question}
                            onPress={() => basculer(q)}
                            activeOpacity={0.85}
                            accessibilityRole="button"
                            accessibilityState={{ expanded: ouverte === q }}
                        >
                            <Text style={styles.questionTexte}>{q}</Text>
                            <Feather
                                name={ouverte === q ? 'chevron-up' : 'chevron-down'}
                                size={18}
                                color={ouverte === q ? JOUR.terracotta : colors.texteDiscret}
                            />
                        </TouchableOpacity>
                        {ouverte === q && <Text style={styles.reponse}>{r}</Text>}
                    </View>
                ))}
            </View>
        </View>
    ));
}

// La même liste en plein écran, pour l'écran de connexion (sans compte)
export default function FenetreFaq({ visible, onClose }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <View style={[styles.fenetre, { paddingTop: insets.top + 12 }]}>
                <View style={styles.entete}>
                    <Text style={styles.titre}>Questions fréquentes</Text>
                    <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Fermer">
                        <Feather name="x" size={24} color={colors.texte} />
                    </TouchableOpacity>
                </View>
                <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }}>
                    <ListeFaq />
                </ScrollView>
            </View>
        </Modal>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        theme: { ...TYPO.h3, color: colors.texte, marginTop: 24, marginBottom: 12 },
        carte: {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.bordure,
            borderRadius: 14,
            paddingHorizontal: 16,
        },
        bordure: { borderTopWidth: 1, borderTopColor: colors.bordure },
        question: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
        questionTexte: { ...TYPO.texte, fontFamily: FONTS.semi, flex: 1, color: colors.texte },
        reponse: { ...TYPO.texte, lineHeight: 21, color: colors.texteSecondaire, paddingBottom: 16 },
        fenetre: { flex: 1, backgroundColor: colors.fond },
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
    });
