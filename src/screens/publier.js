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
    ActivityIndicator,
    Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ChoixLieu from '../components/choix-lieu';
import Bouton from '../components/bouton';
import EnTete from '../components/en-tete';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useUtilisateur } from '../utilisateur';

// Limites du formulaire
const MAX_DESCRIPTION = 500;
const MAX_TITRE = 100;
const MAX_PHOTOS = 3;
const PRIX_MAX = 5000; // même limite que le serveur

// Choix proposés pour la durée et le matériel
const DUREES = ['< 1h', 'Environ 2h', 'Demi-journée'];
const MATERIELS = [
    { key: 'fourni', label: 'Je fournis le matériel' },
    { key: 'a_apporter', label: 'Le bricoleur apporte ses outils' },
];

// Écran Publier, ouvert par le bouton "+" de l'accueil (onBack : flèche retour)
export default function PublierScreen({ onPublish, onBack }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { utilisateur } = useUtilisateur();
    const [titre, setTitre] = useState('');
    const [description, setDescription] = useState('');
    const [prix, setPrix] = useState('');
    const [quartier, setQuartier] = useState('');
    const [latitude, setLatitude] = useState(null);
    const [longitude, setLongitude] = useState(null);
    const [carteVisible, setCarteVisible] = useState(false);
    const [localisationEnCours, setLocalisationEnCours] = useState(false);
    const [photos, setPhotos] = useState([]);
    const [duree, setDuree] = useState('Environ 2h');
    const [materiel, setMateriel] = useState('fourni');
    const [erreurs, setErreurs] = useState({});
    // true pendant l'envoi : empêche de publier deux fois en tapant deux fois sur le bouton
    const [envoi, setEnvoi] = useState(false);

    // Référence du champ description pour y passer avec la touche "Suivant"
    const descriptionRef = useRef(null);

    // Ouvre la carte (en fermant d'abord le clavier)
    const ouvrirCarte = () => {
        Keyboard.dismiss();
        setCarteVisible(true);
    };

    // Lieu confirmé (carte ou position actuelle) : quartier et coordonnées
    const choisirLieu = (lieu) => {
        setQuartier(lieu.quartier);
        setLatitude(lieu.latitude);
        setLongitude(lieu.longitude);
        setErreurs((e) => ({ ...e, adresse: null }));
    };

    // Bouton "crosshair" : prend la position actuelle et cherche le quartier
    const utiliserMaPosition = async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setLocalisationEnCours(true);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Localisation refusée', 'Choisis plutôt le lieu sur la carte.');
                return;
            }
            const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            const [adresse] = await Location.reverseGeocodeAsync(coords);
            const nom = adresse?.district || adresse?.subregion || adresse?.city || 'Bruxelles';
            choisirLieu({ quartier: nom, latitude: coords.latitude, longitude: coords.longitude });
        } catch (erreur) {
            console.log('Position indisponible :', erreur);
            Alert.alert('Position indisponible', 'Choisis plutôt le lieu sur la carte.');
        } finally {
            setLocalisationEnCours(false);
        }
    };

    // Ajoute une photo (3 maximum)
    const ajouterPhoto = (uri) => setPhotos((liste) => [...liste, uri].slice(0, MAX_PHOTOS));

    const prendrePhoto = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
            Alert.alert('Permission refusée', "L'accès à la caméra est nécessaire.");
            return;
        }
        const resultat = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.7 });
        if (!resultat.canceled) ajouterPhoto(resultat.assets[0].uri);
    };

    const choisirPhoto = async () => {
        const resultat = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.7,
        });
        if (!resultat.canceled) ajouterPhoto(resultat.assets[0].uri);
    };

    // Tuile "Ajouter une photo" : choix entre l'appareil photo et la galerie
    const proposerPhoto = () => {
        Keyboard.dismiss();
        Alert.alert('Ajouter une photo', undefined, [
            { text: 'Appareil photo', onPress: prendrePhoto },
            { text: 'Galerie', onPress: choisirPhoto },
            { text: 'Annuler', style: 'cancel' },
        ]);
    };

    const supprimerPhoto = (uri) => {
        // Petit choc quand on retire une photo
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setPhotos((liste) => liste.filter((p) => p !== uri));
    };

    // Puces durée / matériel : vibration de sélection
    const choisir = (setter, valeur) => {
        Haptics.selectionAsync();
        setter(valeur);
    };

    // Vérifie les champs obligatoires et renvoie les erreurs trouvées
    const valider = () => {
        const trouvees = {};
        if (!titre.trim()) trouvees.titre = 'Donne un titre à ta mission.';
        if (!description.trim()) trouvees.description = 'Décris ce dont tu as besoin.';
        const montant = Number(prix.replace(',', '.'));
        if (!prix || Number.isNaN(montant) || montant <= 0) trouvees.prix = 'Indique un prix valide.';
        else if (montant > PRIX_MAX) trouvees.prix = `Le prix ne peut pas dépasser ${PRIX_MAX} €.`;
        if (!quartier) trouvees.adresse = "Choisis l'adresse sur la carte.";
        return trouvees;
    };

    const handleSubmit = async () => {
        if (envoi) return;
        const trouvees = valider();
        setErreurs(trouvees);
        if (Object.keys(trouvees).length > 0) {
            // Vibration d'avertissement : champs manquants (erreurs affichées sous les champs)
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            return;
        }
        setEnvoi(true);
        await onPublish({
            titre: titre.trim(),
            description: description.trim(),
            prix: Number(prix.replace(',', '.')),
            quartier,
            latitude,
            longitude,
            photos,
            photo: photos[0] ?? null,
            duree,
            materiel,
            // Auteur de la mission (caché de l'accueil en mode bricoleur)
            auteurId: 'moi',
            client: { id: 'moi', nom: utilisateur?.nom ?? 'Moi' },
        });
        setEnvoi(false);
    };

    // Libellé de champ + message d'erreur éventuel sous le champ
    const erreur = (cle) => (erreurs[cle] ? <Text style={styles.erreur}>{erreurs[cle]}</Text> : null);

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
            // iPhone : la page remonte pour que le clavier ne cache pas le champ en cours
            automaticallyAdjustKeyboardInsets
            // Le clavier se ferme quand on fait glisser, les boutons restent cliquables
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
        >
            {/* Toucher en dehors des champs ferme le clavier */}
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false} disabled={Platform.OS === 'web'}>
            <View>
            <EnTete titre="Publier une mission" onBack={onBack} />

            {/* Titre */}
            <Text style={styles.label}>Titre de la mission *</Text>
            <TextInput
                style={[styles.input, erreurs.titre && styles.inputErreur]}
                value={titre}
                onChangeText={setTitre}
                placeholder="Ex : Monter un meuble IKEA"
                maxLength={MAX_TITRE}
                placeholderTextColor={colors.texteDiscret}
                // "Suivant" : passe à la description
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => descriptionRef.current?.focus()}
            />
            {erreur('titre')}

            {/* Description avec compteur */}
            <Text style={styles.label}>Description *</Text>
            <TextInput
                ref={descriptionRef}
                style={[styles.input, styles.inputLong, erreurs.description && styles.inputErreur]}
                value={description}
                onChangeText={setDescription}
                placeholder="Détails, dimensions, accès…"
                placeholderTextColor={colors.texteDiscret}
                multiline
                maxLength={MAX_DESCRIPTION}
            />
            <View style={styles.sousChamp}>
                <View style={{ flex: 1 }}>{erreur('description')}</View>
                <Text style={styles.compteur}>{description.length}/{MAX_DESCRIPTION}</Text>
            </View>

            {/* Photos : jusqu'à 3 tuiles + tuile d'ajout */}
            <Text style={styles.label}>Photos</Text>
            <View style={styles.photos}>
                {photos.map((uri) => (
                    <View key={uri} style={styles.tuilePhoto}>
                        <Image source={{ uri }} style={styles.photo} />
                        <TouchableOpacity style={styles.croix} onPress={() => supprimerPhoto(uri)} hitSlop={6}>
                            <Feather name="x" size={12} color={BLANC} />
                        </TouchableOpacity>
                    </View>
                ))}
                {photos.length < MAX_PHOTOS && (
                    <TouchableOpacity style={[styles.tuilePhoto, styles.tuileAjout]} onPress={proposerPhoto}>
                        <Feather name="camera" size={20} color={JOUR.terracotta} />
                        <Text style={styles.tuileAjoutTexte}>Ajouter une photo (optionnel)</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Prix avec le préfixe € */}
            <Text style={styles.label}>Prix proposé *</Text>
            <View style={[styles.input, styles.champLigne, erreurs.prix && styles.inputErreur]}>
                <Text style={styles.prefixe}>€</Text>
                <TextInput
                    style={styles.champInterne}
                    value={prix}
                    onChangeText={setPrix}
                    placeholder="25"
                    placeholderTextColor={colors.texteDiscret}
                    keyboardType="decimal-pad"
                    // "OK" ferme le clavier
                    returnKeyType="done"
                    onSubmitEditing={Keyboard.dismiss}
                />
            </View>
            {erreur('prix')}

            {/* Adresse : choisie sur la carte, ou position actuelle */}
            <Text style={styles.label}>Adresse *</Text>
            <View style={[styles.input, styles.champLigne, erreurs.adresse && styles.inputErreur]}>
                <TouchableOpacity style={styles.champLieu} onPress={ouvrirCarte}>
                    <Feather name="map-pin" size={16} color={JOUR.terracotta} />
                    <Text style={[styles.champLieuTexte, !quartier && { color: colors.texteDiscret }]} numberOfLines={1}>
                        {quartier || 'Choisir sur la carte'}
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={utiliserMaPosition} hitSlop={10} disabled={localisationEnCours}>
                    {localisationEnCours ? (
                        <ActivityIndicator size="small" color={JOUR.terracotta} />
                    ) : (
                        <Feather name="crosshair" size={18} color={JOUR.terracotta} />
                    )}
                </TouchableOpacity>
            </View>
            {erreur('adresse')}

            {/* Durée estimée */}
            <Text style={styles.label}>Durée estimée</Text>
            <View style={styles.puces}>
                {DUREES.map((d) => (
                    <TouchableOpacity
                        key={d}
                        style={[styles.puce, duree === d && styles.puceActive]}
                        onPress={() => choisir(setDuree, d)}
                    >
                        <Text style={[styles.puceTexte, duree === d && styles.puceTexteActif]}>{d}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Matériel */}
            <Text style={styles.label}>Matériel</Text>
            <View style={styles.puces}>
                {MATERIELS.map((m) => (
                    <TouchableOpacity
                        key={m.key}
                        style={[styles.puce, materiel === m.key && styles.puceActive]}
                        onPress={() => choisir(setMateriel, m.key)}
                    >
                        <Text style={[styles.puceTexte, materiel === m.key && styles.puceTexteActif]}>{m.label}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <Bouton titre="Publier la mission" onPress={handleSubmit} chargement={envoi} style={styles.bouton} />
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
    label: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire, marginBottom: 8, marginTop: 16 },
    // Champs : arrondi 10, bordure rouge en cas d'erreur
    input: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 10,
        padding: 14,
        ...TYPO.texte,
        color: colors.texte,
    },
    inputErreur: { borderColor: JOUR.rouge },
    inputLong: { minHeight: 110, textAlignVertical: 'top' },
    erreur: { ...TYPO.petit, color: JOUR.rouge, marginTop: 4 },
    sousChamp: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    compteur: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 4 },
    champLigne: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 0, minHeight: 50 },
    champInterne: { flex: 1, paddingVertical: 14, ...TYPO.texte, color: colors.texte },
    prefixe: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texteSecondaire },
    champLieu: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 14 },
    champLieuTexte: { flex: 1, ...TYPO.texte, color: colors.texte },
    // Photos
    photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    tuilePhoto: { width: 80, height: 80, borderRadius: 10, overflow: 'hidden' },
    photo: { width: '100%', height: '100%' },
    croix: {
        position: 'absolute',
        top: 4,
        right: 4,
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: 'rgba(43,58,66,0.8)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    tuileAjout: {
        backgroundColor: colors.surface,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: colors.bordure,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        padding: 4,
    },
    tuileAjoutTexte: { fontFamily: FONTS.medium, fontSize: 10, lineHeight: 12, color: colors.texteSecondaire, textAlign: 'center' },
    // Puces de choix
    puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    puce: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 999,
    },
    puceActive: { backgroundColor: JOUR.terracotta, borderColor: JOUR.terracotta },
    puceTexte: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire },
    puceTexteActif: { color: BLANC },
    bouton: { marginTop: 24 },
});
