import { useMemo, useRef, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    FlatList,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BLANC, FONTS, TYPO, initiales, useTheme } from '../theme';

export default function ChatScreen({ conversation, onBack, onSend }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const listeRef = useRef(null);
    const [texte, setTexte] = useState('');

    const peutEnvoyer = texte.trim().length > 0;

    // Envoi : on vide le champ, on transmet le message (le clavier reste ouvert)
    const envoyer = () => {
        if (!peutEnvoyer) return;
        // Petit choc à l'envoi
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onSend(texte.trim());
        setTexte('');
    };

    // Une bulle : à droite en terracotta pour moi, à gauche pour l'autre
    const renderMessage = ({ item }) => {
        const deMoi = item.de === 'moi';
        return (
            <View style={[styles.messageBloc, deMoi ? styles.aDroite : styles.aGauche]}>
                <View style={[styles.bulle, deMoi ? styles.bulleMoi : styles.bulleAutre]}>
                    <Text style={[styles.bulleTexte, { color: deMoi ? BLANC : colors.texte }]}>{item.texte}</Text>
                </View>
                <Text style={styles.heure}>{item.heure}</Text>
            </View>
        );
    };

    return (
        // La barre de saisie monte avec le clavier (iOS)
        <KeyboardAvoidingView
            style={[styles.container, { paddingTop: insets.top + 8 }]}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            {/* En-tête : retour, avatar, nom et mission */}
            <View style={styles.entete}>
                <TouchableOpacity style={styles.retour} onPress={onBack}>
                    <Feather name="arrow-left" size={20} color={colors.texte} />
                </TouchableOpacity>
                <View style={styles.avatar}>
                    <Text style={styles.avatarTexte}>{initiales(conversation.nom)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.nom}>{conversation.nom}</Text>
                    <Text style={styles.mission} numberOfLines={1}>{conversation.mission}</Text>
                </View>
            </View>

            {/* Messages : défile tout en bas à l'ouverture et à chaque nouveau message */}
            <FlatList
                ref={listeRef}
                data={conversation.messages}
                keyExtractor={(item) => item.id}
                renderItem={renderMessage}
                contentContainerStyle={styles.listeContenu}
                onContentSizeChange={() => listeRef.current?.scrollToEnd({ animated: true })}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    // Conversation vide : invitation à dire bonjour
                    <View style={styles.vide}>
                        <Feather name="message-circle" size={34} color={colors.texteDiscret} />
                        <Text style={styles.videTexte}>Dis bonjour à {conversation.nom}</Text>
                    </View>
                }
            />

            {/* Barre de saisie + bouton d'envoi (grisé si le champ est vide) */}
            <View style={styles.saisie}>
                <TextInput
                    style={styles.input}
                    value={texte}
                    onChangeText={setTexte}
                    placeholder="Écris ton message"
                    placeholderTextColor={colors.texteDiscret}
                    multiline
                />
                <TouchableOpacity
                    style={[styles.envoyer, !peutEnvoyer && styles.envoyerInactif]}
                    onPress={envoyer}
                    disabled={!peutEnvoyer}
                    activeOpacity={0.85}
                >
                    <Feather name="send" size={18} color={peutEnvoyer ? BLANC : colors.placeholderIcone} />
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    entete: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingBottom: 12,
    },
    retour: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.ombre,
        shadowOpacity: 0.12,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    avatar: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: colors.terracottaPale,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarTexte: { fontFamily: FONTS.bold, fontSize: 15, color: colors.terracottaTexte },
    // Typo du design system
    nom: { ...TYPO.h3, color: colors.texte },
    mission: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 4 },
    listeContenu: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
    messageBloc: { maxWidth: '78%', marginBottom: 12 },
    aDroite: { alignSelf: 'flex-end', alignItems: 'flex-end' },
    aGauche: { alignSelf: 'flex-start', alignItems: 'flex-start' },
    bulle: { borderRadius: 18, paddingVertical: 12, paddingHorizontal: 16 },
    bulleMoi: { backgroundColor: colors.terracotta, borderBottomRightRadius: 4 },
    bulleAutre: { backgroundColor: colors.surface, borderBottomLeftRadius: 4 },
    bulleTexte: { ...TYPO.texte, lineHeight: 20 },
    heure: { fontFamily: FONTS.regular, fontSize: 11, color: colors.texteDiscret, marginTop: 4 },
    vide: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    videTexte: { ...TYPO.texte, color: colors.texteDiscret },
    saisie: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 8,
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 12,
    },
    input: {
        flex: 1,
        maxHeight: 110,
        // Champ de saisie : arrondi 10 avec fine bordure
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 10,
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 12,
        ...TYPO.texte,
        color: colors.texte,
    },
    envoyer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.terracotta,
        alignItems: 'center',
        justifyContent: 'center',
    },
    envoyerInactif: { backgroundColor: colors.placeholder },
});
