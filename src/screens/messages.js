import { useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BLANC, FONTS, TYPO, initiales, useTheme } from '../theme';

export default function MessagesScreen({ conversations = [], onOpen }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();

    return (
        <FlatList
            style={styles.liste}
            contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 24 }}
            data={conversations}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={<Text style={styles.titre}>Messages</Text>}
            // Aucune conversation : petit état vide
            ListEmptyComponent={
                <View style={styles.vide}>
                    <Feather name="message-circle" size={34} color={colors.texteDiscret} />
                    <Text style={styles.videTexte}>Aucune conversation pour l&apos;instant</Text>
                </View>
            }
            renderItem={({ item }) => {
                // Dernier message de la conversation (undefined si elle est vide)
                const dernier = item.messages[item.messages.length - 1];
                return (
                    <TouchableOpacity style={styles.ligne} onPress={() => onOpen(item.id)} activeOpacity={0.85}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarTexte}>{initiales(item.nom)}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <View style={styles.hautRow}>
                                <Text style={styles.nom}>{item.nom}</Text>
                                <Text style={styles.heure}>{dernier ? dernier.heure : ''}</Text>
                            </View>
                            <Text style={styles.mission} numberOfLines={1}>{item.mission}</Text>
                            <View style={styles.basRow}>
                                <Text style={styles.message} numberOfLines={1}>
                                    {/* Aperçu du dernier message ("Photo" pour une image) */}
                                    {dernier ? (dernier.image ? 'Photo' : dernier.texte) : 'Nouvelle conversation'}
                                </Text>
                                {/* Badge du nombre de messages non lus */}
                                {item.nonLus > 0 && (
                                    <View style={styles.badge}>
                                        <Text style={styles.badgeTexte}>{item.nonLus}</Text>
                                    </View>
                                )}
                            </View>
                        </View>
                    </TouchableOpacity>
                );
            }}
        />
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    liste: { flex: 1, backgroundColor: colors.fond },
    // Typo du design system : titre d'écran h1, carte h3, petits textes
    titre: {
        ...TYPO.h1,
        color: colors.texte,
        marginBottom: 16,
    },
    ligne: {
        flexDirection: 'row',
        gap: 12,
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.bordure,
        padding: 16,
        marginBottom: 12,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.terracottaPale,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarTexte: { fontFamily: FONTS.bold, fontSize: 16, color: colors.terracottaTexte },
    hautRow: { flexDirection: 'row', justifyContent: 'space-between' },
    nom: { ...TYPO.h3, color: colors.texte },
    heure: { ...TYPO.petit, color: colors.texteDiscret },
    mission: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.terracottaTexte, marginTop: 4 },
    basRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
    message: { flex: 1, ...TYPO.petit, color: colors.texteSecondaire },
    badge: {
        minWidth: 20,
        height: 20,
        borderRadius: 10,
        paddingHorizontal: 8,
        backgroundColor: colors.terracotta,
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeTexte: { fontFamily: FONTS.bold, fontSize: 11, color: BLANC },
    vide: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 64 },
    videTexte: { ...TYPO.texte, color: colors.texteDiscret },
});
