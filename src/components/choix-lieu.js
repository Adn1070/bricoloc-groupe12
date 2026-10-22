import { useMemo, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, Keyboard, StyleSheet } from 'react-native';
import MapView from 'react-native-maps';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BLANC, FONTS, useTheme } from '../theme';

// Centre de Bruxelles, utilisé si on n'a pas de position de départ
const BRUXELLES = { latitude: 50.8467, longitude: 4.3525 };
// Niveau de zoom : toute la ville, ou un quartier
const ZOOM_VILLE = { latitudeDelta: 0.08, longitudeDelta: 0.08 };
const ZOOM_QUARTIER = { latitudeDelta: 0.01, longitudeDelta: 0.01 };

export default function ChoixLieu({ visible, onClose, onConfirm, positionInitiale }) {
    const { colors, isDark } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const carteRef = useRef(null);
    const [recherche, setRecherche] = useState('');
    const [introuvable, setIntrouvable] = useState(false);
    const [centre, setCentre] = useState(null);

    // Région affichée à l'ouverture : la position de départ, sinon Bruxelles
    const regionDepart = positionInitiale
        ? { ...positionInitiale, ...ZOOM_QUARTIER }
        : { ...BRUXELLES, ...ZOOM_VILLE };

    // Déplace la carte (avec animation) sur des coordonnées
    const centrerSur = (latitude, longitude) => {
        carteRef.current?.animateToRegion({ latitude, longitude, ...ZOOM_QUARTIER }, 500);
    };

    // Ferme la fenêtre et oublie la recherche en cours
    const fermer = () => {
        setRecherche('');
        setIntrouvable(false);
        setCentre(null);
        onClose();
    };

    // Recherche d'un quartier ou d'une adresse (géocodage : texte -> coordonnées)
    const rechercher = async () => {
        Keyboard.dismiss();
        if (!recherche.trim()) return;
        try {
            const resultats = await Location.geocodeAsync(`${recherche}, Bruxelles, Belgique`);
            if (resultats.length > 0) {
                setIntrouvable(false);
                centrerSur(resultats[0].latitude, resultats[0].longitude);
            } else {
                setIntrouvable(true);
            }
        } catch (erreur) {
            console.log('Géocodage impossible :', erreur);
            setIntrouvable(true);
        }
    };

    // Bouton "Ma position" : demande la permission puis centre la carte sur moi
    const allerMaPosition = async () => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') return;
            const position = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });
            centrerSur(position.coords.latitude, position.coords.longitude);
        } catch (erreur) {
            console.log('Position indisponible :', erreur);
        }
    };

    // Confirmer : on lit le centre de la carte et on cherche le nom du quartier
    const confirmer = async () => {
        // Petit choc pour confirmer le choix
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const { latitude, longitude } = centre ?? regionDepart;

        // Géocodage inverse : coordonnées -> adresse (premier nom non vide)
        let quartier = '';
        try {
            const [adresse] = await Location.reverseGeocodeAsync({ latitude, longitude });
            quartier = adresse?.district || adresse?.subregion || adresse?.city || '';
        } catch (erreur) {
            console.log('Géocodage inverse impossible :', erreur);
        }

        onConfirm({ quartier: quartier || 'Bruxelles', latitude, longitude });
        fermer();
    };

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={fermer}>
            <View style={styles.container}>
                {/* Carte plein écran : on la fait glisser sous le repère */}
                <MapView
                    ref={carteRef}
                    style={StyleSheet.absoluteFill}
                    initialRegion={regionDepart}
                    userInterfaceStyle={isDark ? 'dark' : 'light'}
                    onRegionChangeComplete={(region) =>
                        setCentre({ latitude: region.latitude, longitude: region.longitude })
                    }
                />

                {/* Repère fixe au centre de l'écran (sa pointe = le lieu choisi) */}
                <View style={styles.repere} pointerEvents="none">
                    <Feather name="map-pin" size={44} color={colors.terracotta} />
                </View>

                {/* En haut : bouton fermer + recherche d'adresse */}
                <View style={[styles.haut, { paddingTop: insets.top + 12 }]}>
                    <View style={styles.hautRow}>
                        <TouchableOpacity style={styles.boutonRond} onPress={fermer}>
                            <Feather name="x" size={20} color={colors.texte} />
                        </TouchableOpacity>
                        <View style={styles.recherche}>
                            <Feather name="search" size={17} color={colors.texteDiscret} />
                            <TextInput
                                style={styles.rechercheInput}
                                value={recherche}
                                onChangeText={(texte) => {
                                    setRecherche(texte);
                                    setIntrouvable(false);
                                }}
                                placeholder="Quartier ou adresse"
                                placeholderTextColor={colors.texteDiscret}
                                autoCorrect={false}
                                // "Rechercher" lance le géocodage
                                returnKeyType="search"
                                onSubmitEditing={rechercher}
                            />
                        </View>
                    </View>
                    {/* Message si l'adresse n'existe pas */}
                    {introuvable && <Text style={styles.introuvable}>Adresse introuvable</Text>}
                </View>

                {/* En bas : "Ma position" + bouton de confirmation */}
                <View style={[styles.bas, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                    <TouchableOpacity style={[styles.boutonRond, styles.maPosition]} onPress={allerMaPosition}>
                        <Feather name="navigation" size={19} color={colors.terracotta} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.confirmer} onPress={confirmer} activeOpacity={0.85}>
                        <Text style={styles.confirmerTexte}>Confirmer cet emplacement</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    repere: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        marginLeft: -22,
        marginTop: -44,
    },
    haut: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16 },
    hautRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    boutonRond: {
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
    recherche: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.surface,
        borderRadius: 999,
        paddingHorizontal: 16,
        shadowColor: colors.ombre,
        shadowOpacity: 0.12,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    rechercheInput: {
        flex: 1,
        paddingVertical: 12,
        fontFamily: FONTS.regular,
        fontSize: 14,
        color: colors.texte,
    },
    introuvable: {
        alignSelf: 'flex-start',
        marginTop: 8,
        marginLeft: 56,
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 999,
        overflow: 'hidden',
        backgroundColor: colors.surface,
        fontFamily: FONTS.semi,
        fontSize: 12,
        color: colors.rouge,
    },
    bas: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
    maPosition: { alignSelf: 'flex-end', marginBottom: 12 },
    confirmer: {
        backgroundColor: colors.terracotta,
        borderRadius: 999,
        paddingVertical: 16,
        alignItems: 'center',
    },
    confirmerTexte: { fontFamily: FONTS.bold, fontSize: 15, color: BLANC },
});
