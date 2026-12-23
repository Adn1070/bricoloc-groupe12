import { useMemo, useState } from 'react';
import { Alert, Image, Keyboard, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from '../components/bouton';
import EnTete from '../components/en-tete';
import Introuvable from '../components/introuvable';
import MiniCarteMission from '../components/mini-carte-mission';
import { MOTIFS_LITIGE } from '../data/missions';
import { JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';

// Mêmes limites que le serveur (litige.php)
const MIN_CARACTERES = 10;
const MAX_CARACTERES = 500;

// Problème sur une mission : le client le signale (motif, texte, photo), le bricoleur donne sa version
export default function LitigeScreen({ missionId, nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { trouverMission, signalerProbleme, repondreLitige } = useMissions();
    const [motif, setMotif] = useState(null);
    const [texte, setTexte] = useState('');
    const [photo, setPhoto] = useState(null);
    const [envoi, setEnvoi] = useState(false);
    const mission = trouverMission(missionId);
    if (!mission) return <Introuvable onBack={nav.retour} />;

    const estClient = mission.auteurId === 'moi';
    const pret = texte.trim().length >= MIN_CARACTERES && (!estClient || motif);

    const choisirMotif = (cle) => {
        Haptics.selectionAsync();
        setMotif(cle);
    };

    const prendrePhoto = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
            Alert.alert('Permission refusée', "L'accès à la caméra est nécessaire.");
            return;
        }
        const resultat = await ImagePicker.launchCameraAsync({ quality: 0.7 });
        if (!resultat.canceled) setPhoto(resultat.assets[0].uri);
    };
    const choisirPhoto = async () => {
        const resultat = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
        if (!resultat.canceled) setPhoto(resultat.assets[0].uri);
    };
    const proposerPhoto = () => {
        Keyboard.dismiss();
        Alert.alert('Ajouter une photo', undefined, [
            { text: 'Appareil photo', onPress: prendrePhoto },
            { text: 'Galerie', onPress: choisirPhoto },
            { text: 'Annuler', style: 'cancel' },
        ]);
    };

    const envoyer = async () => {
        setEnvoi(true);
        const ok = estClient
            ? await signalerProbleme(mission.id, { motif, description: texte.trim(), photo })
            : await repondreLitige(mission.id, texte.trim());
        setEnvoi(false);
        if (!ok) return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        nav.ouvrir('suivi', { missionId }, { remplacer: true });
    };

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
        >
            <EnTete titre={estClient ? 'Signaler un problème' : 'Donner ma version'} onBack={nav.retour} />
            <MiniCarteMission mission={mission} />

            {/* Ce qui va se passer */}
            <View style={styles.info}>
                <Feather name="info" size={16} color={JOUR.terracotta} />
                <Text style={styles.infoTexte}>
                    {estClient
                        ? "L'argent reste bloqué. Le bricoleur donne sa version, puis l'équipe Brico Loc décide : payer le bricoleur ou te rembourser."
                        : "L'équipe Brico Loc lira les deux versions avant de décider. Tu ne peux répondre qu'une fois."}
                </Text>
            </View>

            {/* Motif (client) */}
            {estClient && (
                <>
                    <Text style={styles.sectionTitre}>Que se passe-t-il ?</Text>
                    <View style={styles.carte}>
                        {MOTIFS_LITIGE.map((m, index) => (
                            <TouchableOpacity
                                key={m.key}
                                style={[styles.motif, index > 0 && styles.motifBordure]}
                                onPress={() => choisirMotif(m.key)}
                                activeOpacity={0.85}
                                accessibilityRole="radio"
                                accessibilityState={{ checked: motif === m.key }}
                            >
                                <Text style={styles.motifTexte}>{m.label}</Text>
                                <View style={[styles.radio, motif === m.key && styles.radioActif]}>
                                    {motif === m.key && <View style={styles.radioPoint} />}
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                </>
            )}

            <Text style={styles.sectionTitre}>Explique en quelques mots</Text>
            <TextInput
                style={styles.champ}
                value={texte}
                onChangeText={setTexte}
                placeholder={estClient ? "Ex. : l'étagère penche et bouge quand on la touche" : "Ex. : j'avais prévenu que le mur était abîmé"}
                placeholderTextColor={colors.texteDiscret}
                multiline
                maxLength={MAX_CARACTERES}
            />
            <Text style={styles.compteur}>
                {texte.length}/{MAX_CARACTERES}
            </Text>

            {/* Photo facultative (client) */}
            {estClient && (photo ? (
                <View>
                    <Image source={{ uri: photo }} style={styles.photo} />
                    <Bouton titre="Retirer la photo" variante="secondaire" icone="trash-2" compact onPress={() => setPhoto(null)} />
                </View>
            ) : (
                <Bouton titre="Ajouter une photo (facultatif)" variante="secondaire" icone="camera" onPress={proposerPhoto} />
            ))}

            <Bouton
                titre={estClient ? 'Envoyer le signalement' : 'Envoyer ma version'}
                icone="send"
                onPress={envoyer}
                desactive={!pret}
                chargement={envoi}
                style={styles.bouton}
            />
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    info: { flexDirection: 'row', gap: 10, marginTop: 20, padding: 12, borderRadius: 12, backgroundColor: colors.terracottaPale },
    infoTexte: { ...TYPO.texte, flex: 1, lineHeight: 20, color: colors.texte },
    sectionTitre: { ...TYPO.h3, color: colors.texte, marginTop: 24, marginBottom: 12 },
    carte: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 14,
        paddingHorizontal: 16,
    },
    motif: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
    motifBordure: { borderTopWidth: 1, borderTopColor: colors.bordure },
    motifTexte: { ...TYPO.texte, flex: 1, color: colors.texte },
    radio: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: colors.texteDiscret,
        alignItems: 'center',
        justifyContent: 'center',
    },
    radioActif: { borderColor: JOUR.terracotta },
    radioPoint: { width: 10, height: 10, borderRadius: 5, backgroundColor: JOUR.terracotta },
    champ: {
        minHeight: 110,
        textAlignVertical: 'top',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 10,
        padding: 16,
        ...TYPO.texte,
        color: colors.texte,
    },
    compteur: { ...TYPO.petit, color: colors.texteDiscret, textAlign: 'right', marginTop: 4, marginBottom: 12 },
    photo: { width: '100%', height: 200, borderRadius: 10, marginBottom: 8 },
    bouton: { marginTop: 24 },
});
