import { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Alert, ActivityIndicator, Platform, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from '../components/bouton';
import EnTete from '../components/en-tete';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useUtilisateur } from '../utilisateur';

// Photo de la carte : sans recadrage (la carte entière doit être lisible)
const OPTIONS_PHOTO = { mediaTypes: ['images'], quality: 0.8 };

// Les deux faces demandées
const FACES = [
    { cle: 'recto', titre: 'Recto', aide: 'Face avec ta photo et ton nom' },
    { cle: 'verso', titre: 'Verso', aide: 'Face arrière de la carte' },
];

// Carte d'identité : obligatoire avant de publier, candidater ou échanger sur une mission.
// Les photos partent sur le serveur dans un dossier fermé au public (jamais montrées aux autres utilisateurs).
// ensuite = { nom, params } : action demandée avant la vérification (ex. publier), reprise une fois validée
export default function CarteIdentiteScreen({ nav, ensuite }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { utilisateur, envoyerCarteIdentite } = useUtilisateur();
    // Aperçu des photos prises pendant cette visite (celles du serveur ne sont jamais renvoyées)
    const [apercus, setApercus] = useState({});
    const [envoiEnCours, setEnvoiEnCours] = useState(null);

    const statut = utilisateur.identite;
    const recue = { recto: utilisateur.identiteRecto, verso: utilisateur.identiteVerso };
    const etat =
        statut === 'verifiee'
            ? { icone: 'check-circle', couleur: JOUR.vert, fond: colors.vertPale, titre: 'Identité vérifiée', texte: 'Tu peux publier, candidater et échanger sur les missions.' }
            : statut === 'refusee'
              ? { icone: 'x-circle', couleur: colors.rouge, fond: colors.terracottaPale, titre: 'Carte refusée', texte: 'La photo était illisible ou ne correspondait pas. Envoie une nouvelle photo des deux faces.' }
              : { icone: 'shield', couleur: JOUR.terracotta, fond: colors.terracottaPale, titre: 'Vérification à faire', texte: 'Envoie le recto et le verso de ta carte d’identité pour débloquer les missions.' };

    // Prise de la photo (appareil photo ou galerie), puis envoi immédiat au serveur
    const prendre = async (face, source) => {
        try {
            let resultat;
            if (source === 'camera' && Platform.OS !== 'web') {
                const { granted } = await ImagePicker.requestCameraPermissionsAsync();
                if (!granted) {
                    Alert.alert('Appareil photo', "Autorise l'appareil photo dans les réglages pour photographier ta carte.");
                    return;
                }
                resultat = await ImagePicker.launchCameraAsync(OPTIONS_PHOTO);
            } else {
                resultat = await ImagePicker.launchImageLibraryAsync(OPTIONS_PHOTO);
            }
            if (resultat.canceled) return;
            const uri = resultat.assets[0].uri;
            setEnvoiEnCours(face);
            const erreur = await envoyerCarteIdentite(face, uri);
            setEnvoiEnCours(null);
            if (erreur) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                Alert.alert('Photo non envoyée', erreur);
                return;
            }
            setApercus((a) => ({ ...a, [face]: uri }));
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch (e) {
            setEnvoiEnCours(null);
            console.log('Photo de la carte impossible :', e);
        }
    };

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
        >
            <EnTete titre="Carte d'identité" onBack={nav.retour} />

            {/* État de la vérification */}
            <View style={[styles.etat, { backgroundColor: etat.fond }]}>
                <Feather name={etat.icone} size={22} color={etat.couleur} />
                <View style={{ flex: 1 }}>
                    <Text style={[styles.etatTitre, { color: etat.couleur }]}>{etat.titre}</Text>
                    <Text style={styles.etatTexte}>{etat.texte}</Text>
                </View>
            </View>

            {/* Carte validée : on reprend là où on s'était arrêté */}
            {statut === 'verifiee' && ensuite && (
                <Bouton
                    titre={ensuite.nom === 'publier' ? 'Continuer : publier ma mission' : 'Continuer : envoyer ma candidature'}
                    icone="arrow-right"
                    onPress={() => nav.ouvrir(ensuite.nom, ensuite.params, { remplacer: true })}
                />
            )}

            {/* Les deux faces */}
            {FACES.map((f) => {
                const envoyee = recue[f.cle] || apercus[f.cle];
                return (
                    <View key={f.cle} style={styles.carte}>
                        <View style={styles.faceEntete}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.faceTitre}>{f.titre}</Text>
                                <Text style={styles.faceAide}>{f.aide}</Text>
                            </View>
                            {envoyee && (
                                <View style={styles.pastille}>
                                    <Feather name="check" size={12} color={BLANC} />
                                    <Text style={styles.pastilleTexte}>Envoyé</Text>
                                </View>
                            )}
                        </View>

                        {/* Cadre au format carte bancaire / carte d'identité */}
                        <View style={styles.cadre}>
                            {envoiEnCours === f.cle ? (
                                <ActivityIndicator color={JOUR.terracotta} />
                            ) : apercus[f.cle] ? (
                                <Image source={{ uri: apercus[f.cle] }} style={styles.apercu} resizeMode="cover" />
                            ) : (
                                <Feather name={envoyee ? 'lock' : 'credit-card'} size={30} color={colors.texteDiscret} />
                            )}
                        </View>

                        <View style={styles.boutons}>
                            <TouchableOpacity
                                style={[styles.bouton, styles.boutonPlein]}
                                onPress={() => prendre(f.cle, 'camera')}
                                disabled={envoiEnCours !== null}
                                activeOpacity={0.85}
                            >
                                <Feather name="camera" size={16} color={BLANC} />
                                <Text style={[styles.boutonTexte, { color: BLANC }]}>{envoyee ? 'Reprendre' : 'Photographier'}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.bouton, styles.boutonContour]}
                                onPress={() => prendre(f.cle, 'galerie')}
                                disabled={envoiEnCours !== null}
                                activeOpacity={0.85}
                            >
                                <Feather name="image" size={16} color={JOUR.terracotta} />
                                <Text style={[styles.boutonTexte, { color: JOUR.terracotta }]}>Galerie</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                );
            })}

            {/* Conseils et confidentialité */}
            <Text style={styles.sectionTitre}>Pour une photo valable</Text>
            {[
                'La carte entière dans le cadre, posée à plat',
                'Bien éclairée, sans reflet ni flou',
                'Une carte d’identité, un titre de séjour ou un passeport en cours de validité',
            ].map((t) => (
                <View key={t} style={styles.conseil}>
                    <Feather name="check" size={14} color={JOUR.vert} />
                    <Text style={styles.conseilTexte}>{t}</Text>
                </View>
            ))}
            <View style={styles.confidentiel}>
                <Feather name="lock" size={16} color={colors.texteSecondaire} />
                <Text style={styles.confidentielTexte}>
                    Tes photos sont rangées dans un dossier privé du serveur. Elles ne sont jamais montrées aux autres
                    utilisateurs : seule l’équipe Bricoloc peut les consulter pour vérifier ton compte.
                </Text>
            </View>
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.fond },
        etat: { flexDirection: 'row', gap: 12, borderRadius: 14, padding: 14, marginTop: 8, marginBottom: 8 },
        etatTitre: { ...TYPO.h3 },
        etatTexte: { ...TYPO.petit, color: colors.texte, marginTop: 2 },
        carte: {
            backgroundColor: colors.surface,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.bordure,
            padding: 16,
            marginTop: 12,
            gap: 12,
        },
        faceEntete: { flexDirection: 'row', alignItems: 'center' },
        faceTitre: { ...TYPO.h3, color: colors.texte },
        faceAide: { ...TYPO.petit, color: colors.texteSecondaire },
        pastille: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: JOUR.vert,
            borderRadius: 999,
            paddingHorizontal: 10,
            paddingVertical: 4,
        },
        pastilleTexte: { ...TYPO.petit, fontFamily: FONTS.semi, color: BLANC },
        // Format d'une carte d'identité (85,6 × 54 mm)
        cadre: {
            aspectRatio: 85.6 / 54,
            borderRadius: 12,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: colors.bordure,
            backgroundColor: colors.inputFond,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
        },
        apercu: { width: '100%', height: '100%' },
        boutons: { flexDirection: 'row', gap: 10 },
        bouton: {
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderRadius: 12,
            paddingVertical: 12,
        },
        boutonPlein: { backgroundColor: JOUR.terracotta },
        boutonContour: { borderWidth: 1.5, borderColor: JOUR.terracotta },
        boutonTexte: { ...TYPO.bouton },
        sectionTitre: { ...TYPO.h2, color: colors.texte, marginTop: 24, marginBottom: 8 },
        conseil: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
        conseilTexte: { ...TYPO.texte, color: colors.texte, flex: 1 },
        confidentiel: {
            flexDirection: 'row',
            gap: 10,
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 12,
            marginTop: 12,
        },
        confidentielTexte: { ...TYPO.petit, color: colors.texteSecondaire, flex: 1 },
    });
