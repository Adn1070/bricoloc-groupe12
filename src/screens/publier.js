import { useMemo, useRef, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Image,
    TouchableOpacity,
    ScrollView,
    Alert,
    StyleSheet,
    Keyboard,
    TouchableWithoutFeedback,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ChoixLieu from '../components/choix-lieu';
import Bouton from '../components/bouton';
import { BLANC, FONTS, TYPO, useTheme } from '../theme';

// Écran Publier, ouvert par le bouton "+" de l'accueil (onBack : flèche retour)
export default function PublierScreen({ onPublish, onBack }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const [titre, setTitre] = useState('');
    const [description, setDescription] = useState('');
    const [prix, setPrix] = useState('');
    const [quartier, setQuartier] = useState('');
    const [latitude, setLatitude] = useState(null);
    const [longitude, setLongitude] = useState(null);
    const [carteVisible, setCarteVisible] = useState(false);
    const [photo, setPhoto] = useState(null);

    // Référence du champ description pour y passer avec la touche "Suivant"
    const descriptionRef = useRef(null);

    // Ouvre la carte (en fermant d'abord le clavier)
    const ouvrirCarte = () => {
        Keyboard.dismiss();
        setCarteVisible(true);
    };

    // Lieu confirmé sur la carte : on garde le quartier et ses coordonnées
    const choisirLieu = (lieu) => {
        setQuartier(lieu.quartier);
        setLatitude(lieu.latitude);
        setLongitude(lieu.longitude);
    };

    const prendrePhoto = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
            Alert.alert('Permission refusée', "L'accès à la caméra est nécessaire.");
            return;
        }
        const resultat = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.7,
        });
        if (!resultat.canceled) {
            setPhoto(resultat.assets[0].uri);
        }
    };

    const choisirPhoto = async () => {
        const resultat = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.7,
        });
        if (!resultat.canceled) {
            setPhoto(resultat.assets[0].uri);
        }
    };

    const supprimerPhoto = () => {
        // Petit choc quand on retire la photo
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setPhoto(null);
    };

    const handleSubmit = () => {
        if (!titre || !prix || !quartier) {
            // Vibration d'avertissement : champs manquants
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            Alert.alert('Champs manquants', 'Le titre, le prix et le quartier sont obligatoires.');
            return;
        }
        // Vibration de succès : mission publiée
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onPublish({
            id: String(Date.now()),
            titre,
            description,
            prix: Number(prix),
            quartier,
            latitude,
            longitude,
            photo,
            statut: 'publiee',
            client: 'Moi',
            // Auteur de la mission (caché de l'accueil en mode bricoleur)
            auteurId: 'moi',
        });
        setTitre('');
        setDescription('');
        setPrix('');
        setQuartier('');
        setLatitude(null);
        setLongitude(null);
        setPhoto(null);
    };

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
            // Le clavier se ferme quand on fait glisser, les boutons restent cliquables
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
        >
            {/* Toucher en dehors des champs ferme le clavier */}
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
            <View>
            {/* En-tête : flèche retour vers l'accueil + titre */}
            <View style={styles.entete}>
                {onBack && (
                    <TouchableOpacity style={styles.retour} onPress={onBack} hitSlop={8}>
                        <Feather name="arrow-left" size={20} color={colors.texte} />
                    </TouchableOpacity>
                )}
                <Text style={styles.titre}>Publier une mission</Text>
            </View>
            <Text style={styles.sousTitre}>Décris ce dont tu as besoin, un voisin s&apos;en occupe.</Text>

            <View style={styles.carte}>
                <Text style={styles.label}>Photo</Text>
                {photo ? (
                    <View style={styles.apercuZone}>
                        <Image source={{ uri: photo }} style={styles.apercu} />
                        <TouchableOpacity style={styles.croix} onPress={supprimerPhoto}>
                            <Feather name="x" size={16} color={BLANC} />
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={styles.vide}>
                        <Feather name="image" size={30} color={colors.placeholderIcone} />
                    </View>
                )}

                <View style={styles.photoBoutons}>
                    <TouchableOpacity style={styles.photoBouton} onPress={prendrePhoto}>
                        <Feather name="camera" size={16} color={colors.terracottaTexte} />
                        <Text style={styles.photoBoutonTexte}>Prendre une photo</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.photoBouton} onPress={choisirPhoto}>
                        <Feather name="image" size={16} color={colors.terracottaTexte} />
                        <Text style={styles.photoBoutonTexte}>Galerie</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.label}>Titre</Text>
                <TextInput
                    style={styles.input}
                    value={titre}
                    onChangeText={setTitre}
                    placeholder="Ex : Monter une armoire"
                    placeholderTextColor={colors.texteDiscret}
                    // "Suivant" : passe à la description
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => descriptionRef.current?.focus()}
                />

                <Text style={styles.label}>Description</Text>
                <TextInput
                    ref={descriptionRef}
                    style={[styles.input, styles.inputLong]}
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Détails, outils disponibles..."
                    placeholderTextColor={colors.texteDiscret}
                    multiline
                />

                <Text style={styles.label}>Prix proposé (€)</Text>
                <TextInput
                    style={styles.input}
                    value={prix}
                    onChangeText={setPrix}
                    placeholder="25"
                    placeholderTextColor={colors.texteDiscret}
                    keyboardType="numeric"
                    // Dernier champ à taper : "OK" ferme le clavier
                    returnKeyType="done"
                    onSubmitEditing={Keyboard.dismiss}
                />

                {/* Quartier : pas de saisie, on le choisit sur la carte */}
                <Text style={styles.label}>Quartier</Text>
                <TouchableOpacity style={[styles.input, styles.champLieu]} onPress={ouvrirCarte}>
                    <Feather name="map-pin" size={16} color={colors.terracotta} />
                    <Text style={[styles.champLieuTexte, !quartier && { color: colors.texteDiscret }]}>
                        {quartier || 'Choisir sur la carte'}
                    </Text>
                </TouchableOpacity>

                <Bouton titre="Publier la mission" onPress={handleSubmit} style={styles.bouton} />
            </View>
            </View>
            </TouchableWithoutFeedback>

            {/* Fenêtre plein écran avec la carte */}
            <ChoixLieu
                visible={carteVisible}
                onClose={() => setCarteVisible(false)}
                onConfirm={choisirLieu}
                positionInitiale={latitude !== null ? { latitude, longitude } : null}
            />
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    entete: { flexDirection: 'row', alignItems: 'center', gap: 12 },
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
    // Typo du design system
    titre: { ...TYPO.h1, color: colors.texte },
    sousTitre: {
        ...TYPO.texte,
        color: colors.texteDiscret,
        marginTop: 4,
        marginBottom: 16,
    },
    // Carte : arrondi 14, fine bordure, sans ombre
    carte: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.bordure, padding: 16 },
    label: {
        fontFamily: FONTS.semi,
        fontSize: 12,
        color: '#6c7b84',
        marginBottom: 8,
        marginTop: 12,
    },
    input: {
        backgroundColor: colors.inputFond,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 10,
        padding: 16,
        ...TYPO.texte,
        color: colors.texte,
    },
    inputLong: { minHeight: 90, textAlignVertical: 'top' },
    champLieu: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    champLieuTexte: { flex: 1, ...TYPO.texte, color: colors.texte },
    vide: {
        height: 130,
        borderRadius: 16,
        backgroundColor: colors.placeholder,
        alignItems: 'center',
        justifyContent: 'center',
    },
    apercuZone: { height: 180, borderRadius: 16, overflow: 'hidden' },
    apercu: { width: '100%', height: '100%' },
    croix: {
        position: 'absolute',
        top: 10,
        right: 10,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(43,58,66,0.8)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    photoBoutons: { flexDirection: 'row', gap: 12, marginTop: 12 },
    photoBouton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: colors.terracottaPale,
        paddingVertical: 12,
        borderRadius: 999,
    },
    photoBoutonTexte: { fontFamily: FONTS.bold, fontSize: 13, color: colors.terracottaTexte },
    bouton: { marginTop: 24 },
});