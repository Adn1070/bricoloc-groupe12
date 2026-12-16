import { useMemo, useRef, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Image,
    FlatList,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    Alert,
    Linking,
    Modal,
    StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../components/avatar';
import PanneauBas from '../components/panneau-bas';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { ouvrirWhatsApp } from '../utils/whatsapp';

// Conversation avec une personne. onSend(texte, image) envoie un message (texte ou photo),
// onOuvrirMission(missionId) ouvre la mission liée à la conversation.
export default function ChatScreen({ conversation, onBack, onSend, onOuvrirMission, onOuvrirProfil }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { missions } = useMissions();
    const listeRef = useRef(null);
    const [texte, setTexte] = useState('');
    // Menu du trombone et photo affichée en plein écran (URI ou null)
    const [menuPhoto, setMenuPhoto] = useState(false);
    const [photoPleinEcran, setPhotoPleinEcran] = useState(null);

    const peutEnvoyer = texte.trim().length > 0;
    // Mission liée à la conversation (par son id en base : deux missions peuvent avoir le même titre)
    const mission = missions.find((m) => m.idServeur === conversation.missionIdServeur);
    // Numéro de l'autre personne : donné par le serveur seulement après l'acceptation
    const telephone = mission
        ? mission.auteurId === 'moi'
            ? mission.bricoleurAccepte?.telephone
            : mission.client?.telephone
        : null;

    // Envoi : on vide le champ, on transmet le message (le clavier reste ouvert)
    const envoyer = () => {
        if (!peutEnvoyer) return;
        // Petit choc à l'envoi
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onSend(texte.trim());
        setTexte('');
    };

    // Trombone : photo prise avec l'appareil ou choisie dans la galerie, envoyée comme message image
    const envoyerPhoto = async (source) => {
        setMenuPhoto(false);
        // Petite pause pour laisser le menu se fermer avant d'ouvrir l'appareil photo (iOS)
        await new Promise((resolve) => setTimeout(resolve, 400));
        try {
            let resultat;
            if (source === 'camera') {
                const { granted } = await ImagePicker.requestCameraPermissionsAsync();
                if (!granted) {
                    Alert.alert('Appareil photo', "Autorise l'appareil photo dans les réglages pour prendre une photo.");
                    return;
                }
                resultat = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
            } else {
                resultat = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
            }
            if (resultat.canceled) return;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onSend('', resultat.assets[0].uri);
        } catch (erreur) {
            // Par exemple : pas d'appareil photo sur le simulateur
            console.log('Photo indisponible :', erreur);
            Alert.alert('Photo indisponible', "Impossible d'ouvrir l'appareil photo sur cet appareil.");
        }
    };

    // Appel : ouvre le téléphone avec le numéro de l'autre personne
    const appeler = () =>
        Linking.openURL(`tel:${telephone.replace(/[^0-9+]/g, '')}`).catch(() =>
            Alert.alert('Appel impossible', "Cet appareil ne peut pas passer d'appel.")
        );

    // Menu "…" : voir la mission, WhatsApp ou annuler
    const ouvrirMenu = () => {
        Alert.alert(conversation.nom, conversation.mission, [
            ...(mission ? [{ text: 'Voir la mission', onPress: () => onOuvrirMission(mission.id) }] : []),
            {
                text: 'Contacter via WhatsApp',
                onPress: () =>
                    ouvrirWhatsApp(`Bonjour ${conversation.nom}, c'est pour la mission « ${conversation.mission} » sur Brico Loc.`, telephone),
            },
            { text: 'Annuler', style: 'cancel' },
        ]);
    };

    // Une bulle : à droite (orange clair) pour moi, à gauche (blanche bordée) pour l'autre
    const renderMessage = ({ item }) => {
        const deMoi = item.de === 'moi';
        return (
            <View style={[styles.messageBloc, deMoi ? styles.aDroite : styles.aGauche]}>
                <View style={[styles.bulle, deMoi ? styles.bulleMoi : styles.bulleAutre, item.image && styles.bulleImage]}>
                    {item.image ? (
                        // Toucher la photo l'ouvre en plein écran
                        <TouchableOpacity onPress={() => setPhotoPleinEcran(item.image)} activeOpacity={0.9}>
                            <Image source={{ uri: item.image }} style={styles.image} />
                        </TouchableOpacity>
                    ) : (
                        <Text style={styles.bulleTexte}>{item.texte}</Text>
                    )}
                </View>
                {/* Heure, et coches de lecture pour mes messages */}
                <View style={styles.infoMessage}>
                    <Text style={styles.heure}>{item.heure}</Text>
                    {/* 1 coche grise = en cours d'envoi, 2 grises = envoyé, 2 bleues = lu */}
                    {deMoi && (
                        <View style={styles.coches}>
                            <Feather name="check" size={12} color={item.lu ? colors.bleuCoche : colors.texteDiscret} />
                            {item.idServeur != null && (
                                <Feather
                                    name="check"
                                    size={12}
                                    color={item.lu ? colors.bleuCoche : colors.texteDiscret}
                                    style={styles.coche2}
                                />
                            )}
                        </View>
                    )}
                </View>
            </View>
        );
    };

    return (
        // La barre de saisie monte avec le clavier (iOS)
        <KeyboardAvoidingView
            style={[styles.container, { paddingTop: insets.top + 8 }]}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            {/* En-tête : retour, avatar, nom + "En ligne", appel et menu */}
            <View style={styles.entete}>
                <TouchableOpacity style={styles.retour} onPress={onBack} hitSlop={8}>
                    <Feather name="arrow-left" size={20} color={colors.texte} />
                </TouchableOpacity>
                {/* Toucher le nom ouvre le profil de la personne */}
                <TouchableOpacity
                    style={styles.personne}
                    onPress={() => conversation.autreIdServeur && onOuvrirProfil?.(conversation.autreIdServeur, conversation.nom)}
                    disabled={!conversation.autreIdServeur}
                    activeOpacity={0.7}
                >
                    <Avatar nom={conversation.nom} taille={42} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.nom} numberOfLines={1}>{conversation.nom}</Text>
                        <Text style={styles.enLigneTexte}>{conversation.autreIdServeur ? 'Voir le profil' : ' '}</Text>
                    </View>
                </TouchableOpacity>
                {/* Bouton appel seulement si on connaît le numéro (après acceptation, s'il l'a donné) */}
                {telephone ? (
                    <TouchableOpacity onPress={appeler} hitSlop={10} style={styles.action}>
                        <Feather name="phone" size={20} color={colors.texte} />
                    </TouchableOpacity>
                ) : null}
                <TouchableOpacity onPress={ouvrirMenu} hitSlop={10} style={styles.action}>
                    <Feather name="more-horizontal" size={22} color={colors.texte} />
                </TouchableOpacity>
            </View>
            {/* Mission concernée */}
            <Text style={styles.mission} numberOfLines={1}>{conversation.mission}</Text>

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

            {/* Barre du bas : trombone, champ, bouton d'envoi (grisé si le champ est vide) */}
            <View style={[styles.saisie, { paddingBottom: Math.max(insets.bottom, 12) }]}>
                <TouchableOpacity onPress={() => setMenuPhoto(true)} hitSlop={8} style={styles.trombone}>
                    <Feather name="paperclip" size={20} color={colors.texteSecondaire} />
                </TouchableOpacity>
                <TextInput
                    style={styles.input}
                    value={texte}
                    onChangeText={setTexte}
                    placeholder="Écrire un message…"
                    placeholderTextColor={colors.texteDiscret}
                    multiline
                />
                <TouchableOpacity
                    style={[styles.envoyer, !peutEnvoyer && styles.envoyerInactif]}
                    onPress={envoyer}
                    disabled={!peutEnvoyer}
                    activeOpacity={0.85}
                >
                    <Feather name="send" size={18} color={BLANC} />
                </TouchableOpacity>
            </View>

            {/* Menu du trombone */}
            <PanneauBas visible={menuPhoto} titre="Envoyer une photo" onClose={() => setMenuPhoto(false)}>
                <TouchableOpacity style={styles.option} onPress={() => envoyerPhoto('camera')}>
                    <Feather name="camera" size={20} color={colors.texte} />
                    <Text style={styles.optionTexte}>Prendre une photo</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.option} onPress={() => envoyerPhoto('galerie')}>
                    <Feather name="image" size={20} color={colors.texte} />
                    <Text style={styles.optionTexte}>Choisir dans la galerie</Text>
                </TouchableOpacity>
            </PanneauBas>

            {/* Photo en plein écran : fond noir, croix pour fermer */}
            <Modal
                visible={photoPleinEcran !== null}
                transparent
                animationType="fade"
                onRequestClose={() => setPhotoPleinEcran(null)}
            >
                <View style={styles.pleinEcran}>
                    {photoPleinEcran && (
                        <Image source={{ uri: photoPleinEcran }} style={styles.imagePleinEcran} resizeMode="contain" />
                    )}
                    <TouchableOpacity
                        style={[styles.fermer, { top: insets.top + 12 }]}
                        onPress={() => setPhotoPleinEcran(null)}
                        hitSlop={10}
                    >
                        <Feather name="x" size={22} color={BLANC} />
                    </TouchableOpacity>
                </View>
            </Modal>
        </KeyboardAvoidingView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    // En-tête
    entete: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
    personne: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
    retour: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        alignItems: 'center',
        justifyContent: 'center',
    },
    nom: { ...TYPO.h3, color: colors.texte },
    enLigneTexte: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 2 },
    action: { padding: 4 },
    mission: {
        ...TYPO.petit,
        color: colors.texteSecondaire,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: colors.bordure,
    },
    // Messages
    listeContenu: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12 },
    messageBloc: { maxWidth: '78%', marginBottom: 12 },
    aDroite: { alignSelf: 'flex-end', alignItems: 'flex-end' },
    aGauche: { alignSelf: 'flex-start', alignItems: 'flex-start' },
    bulle: { borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 },
    bulleMoi: { backgroundColor: colors.terracottaPale, borderBottomRightRadius: 4 },
    bulleAutre: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderBottomLeftRadius: 4,
    },
    bulleImage: { padding: 4 },
    image: { width: 200, height: 150, borderRadius: 12 },
    bulleTexte: { ...TYPO.texte, lineHeight: 20, color: colors.texte },
    infoMessage: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
    heure: { ...TYPO.petit, fontSize: 11, color: colors.texteDiscret },
    coches: { flexDirection: 'row' },
    coche2: { marginLeft: -7 },
    vide: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    videTexte: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texteDiscret },
    // Barre de saisie
    saisie: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 8,
        paddingHorizontal: 16,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: colors.bordure,
        backgroundColor: colors.surface,
    },
    trombone: { height: 44, justifyContent: 'center' },
    input: {
        flex: 1,
        maxHeight: 110,
        backgroundColor: colors.fond,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingTop: 12,
        paddingBottom: 12,
        ...TYPO.texte,
        // 16 px minimum : sinon l'iPhone zoome sur le champ (version web)
        fontSize: 16,
        color: colors.texte,
    },
    envoyer: {
        width: 44,
        height: 44,
        borderRadius: 10,
        backgroundColor: JOUR.terracotta,
        alignItems: 'center',
        justifyContent: 'center',
    },
    envoyerInactif: { opacity: 0.5 },
    // Menu du trombone
    option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
    optionTexte: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texte },
    // Photo en plein écran (fond noir, quel que soit le thème)
    pleinEcran: { flex: 1, backgroundColor: '#000000', justifyContent: 'center' },
    imagePleinEcran: { width: '100%', height: '100%' },
    fermer: {
        position: 'absolute',
        right: 16,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
