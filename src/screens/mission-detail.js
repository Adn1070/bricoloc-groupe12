import { useMemo } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import MapView, { Circle } from 'react-native-maps';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { STATUT_LABELS } from '../data/missions';
import { trouverQuartier } from '../data/quartiers';
import { formaterDistance } from '../utils/distance';
import { envoyerNotification } from '../utils/notifications';
import { ARDOISE, BLANC, FONTS, STATUT_STYLE, initiales, useTheme } from '../theme';

export default function MissionDetail({ mission, onBack, onContacter }) {
    const { colors, isDark } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const statut = STATUT_STYLE[mission.statut] || STATUT_STYLE.publiee;
    const peutPostuler = mission.statut === 'publiee';

    // Coordonnées de la mission, sinon celles de son quartier (null si inconnu)
    const zone =
        mission.latitude != null && mission.longitude != null
            ? { latitude: mission.latitude, longitude: mission.longitude }
            : trouverQuartier(mission.quartier);

    const postuler = () => {
        // Vibration de succès : candidature envoyée
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Candidature envoyée', `Ta candidature pour "${mission.titre}" a bien été envoyée.`);

        // SIMULATION pour la démo : le client "accepte" 8 s plus tard.
        // Sera remplacé par une vraie notification push envoyée par le serveur quand l'API existera.
        envoyerNotification(
            'Candidature acceptée',
            `${mission.client} a accepté ta candidature pour « ${mission.titre} ».`,
            8
        );
    };

    return (
        <View style={styles.container}>
            <TouchableOpacity style={[styles.retour, { top: insets.top + 8 }]} onPress={onBack}>
                <Feather name="arrow-left" size={20} color={ARDOISE} />
            </TouchableOpacity>

            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.photoZone}>
                    {mission.photo ? (
                        <Image source={{ uri: mission.photo }} style={styles.photo} />
                    ) : (
                        <Feather name="image" size={44} color={colors.placeholderIcone} />
                    )}
                </View>

                <View style={styles.feuille}>
                    <View style={[styles.statut, { backgroundColor: statut.bg === '#ffffff' ? colors.terracotta : statut.bg }]}>
                        <Text style={[styles.statutTexte, { color: BLANC }]}>
                            {STATUT_LABELS[mission.statut]}
                        </Text>
                    </View>

                    <Text style={styles.titre}>{mission.titre}</Text>

                    <View style={styles.vendeur}>
                        <View style={styles.vendeurAvatar}>
                            <Text style={styles.vendeurInitiales}>{initiales(mission.client)}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.vendeurNom}>{mission.client}</Text>
                            <Text style={styles.vendeurLieu}>
                                {mission.quartier}
                                {/* Distance calculée sur l'accueil, si la position est connue */}
                                {mission.distanceKm != null && ` · à ${formaterDistance(mission.distanceKm)} de vous`}
                            </Text>
                        </View>
                        <TouchableOpacity
                            style={styles.chat}
                            onPress={() => {
                                // Petit choc puis ouverture de la conversation avec le client
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                onContacter(mission);
                            }}
                        >
                            <Feather name="message-circle" size={18} color={BLANC} />
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.sectionTitre}>Description</Text>
                    <Text style={styles.description}>
                        {mission.description || 'Aucune description fournie.'}
                    </Text>

                    {/* Zone approximative : un cercle de 300 m plutôt que l'adresse exacte */}
                    {zone && (
                        <>
                            <Text style={styles.sectionTitre}>Zone</Text>
                            <View style={styles.carteZone}>
                                <MapView
                                    style={StyleSheet.absoluteFill}
                                    initialRegion={{ ...zone, latitudeDelta: 0.015, longitudeDelta: 0.015 }}
                                    userInterfaceStyle={isDark ? 'dark' : 'light'}
                                    scrollEnabled={false}
                                    zoomEnabled={false}
                                    pitchEnabled={false}
                                    rotateEnabled={false}
                                >
                                    <Circle
                                        center={zone}
                                        radius={300}
                                        fillColor="rgba(224, 122, 62, 0.2)"
                                        strokeColor={colors.terracotta}
                                        strokeWidth={2}
                                    />
                                </MapView>
                            </View>
                            <Text style={styles.legendeZone}>
                                {"Zone approximative · l'adresse exacte est donnée après acceptation"}
                            </Text>
                        </>
                    )}

                    <View style={styles.tags}>
                        <View style={styles.tag}>
                            <Feather name="map-pin" size={12} color={colors.texteSecondaire} />
                            <Text style={styles.tagTexte}>{mission.quartier}</Text>
                        </View>
                        <View style={styles.tag}>
                            <Feather name="tool" size={12} color={colors.texteSecondaire} />
                            <Text style={styles.tagTexte}>Montage</Text>
                        </View>
                    </View>
                </View>
            </ScrollView>

            <View style={styles.barre}>
                <View>
                    <Text style={styles.prixLabel}>Prix proposé</Text>
                    <Text style={styles.prix}>{mission.prix} €</Text>
                </View>
                {peutPostuler ? (
                    <TouchableOpacity style={styles.postuler} onPress={postuler} activeOpacity={0.85}>
                        <Text style={styles.postulerTexte}>Postuler</Text>
                    </TouchableOpacity>
                ) : (
                    <View style={[styles.postuler, { backgroundColor: colors.placeholder }]}>
                        <Text style={[styles.postulerTexte, { color: colors.texteDiscret }]}>Indisponible</Text>
                    </View>
                )}
            </View>
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    retour: {
        position: 'absolute',
        left: 16,
        zIndex: 10,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: BLANC,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.ombre,
        shadowOpacity: 0.12,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    photoZone: {
        height: 268,
        backgroundColor: colors.placeholder,
        alignItems: 'center',
        justifyContent: 'center',
    },
    photo: { width: '100%', height: '100%' },
    feuille: {
        backgroundColor: colors.fond,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        marginTop: -28,
        padding: 16,
    },
    statut: {
        alignSelf: 'flex-start',
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 999,
    },
    statutTexte: { fontFamily: FONTS.bold, fontSize: 12 },
    titre: {
        fontFamily: FONTS.extra,
        fontSize: 26,
        lineHeight: 32,
        letterSpacing: -0.9,
        color: colors.texte,
        marginTop: 12,
    },
    vendeur: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: colors.surface,
        borderRadius: 20,
        padding: 16,
        marginTop: 16,
    },
    vendeurAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.terracottaPale,
        alignItems: 'center',
        justifyContent: 'center',
    },
    vendeurInitiales: { fontFamily: FONTS.bold, fontSize: 15, color: colors.terracottaTexte },
    vendeurNom: { fontFamily: FONTS.bold, fontSize: 15, color: colors.texte },
    vendeurLieu: { fontFamily: FONTS.regular, fontSize: 12, color: colors.texteDiscret, marginTop: 4 },
    chat: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.vert,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sectionTitre: {
        fontFamily: FONTS.bold,
        fontSize: 16,
        color: colors.texte,
        marginTop: 24,
        marginBottom: 8,
    },
    description: {
        fontFamily: FONTS.regular,
        fontSize: 14,
        lineHeight: 23,
        color: colors.texteSecondaire,
    },
    carteZone: { height: 160, borderRadius: 20, overflow: 'hidden' },
    legendeZone: { fontFamily: FONTS.regular, fontSize: 12, color: colors.texteDiscret, marginTop: 8 },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
    tag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: colors.surface,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 999,
    },
    tagTexte: { fontFamily: FONTS.semi, fontSize: 12, color: colors.texteSecondaire },
    barre: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: 24,
        marginHorizontal: 12,
        marginBottom: 12,
        paddingVertical: 12,
        paddingLeft: 16,
        paddingRight: 12,
        shadowColor: colors.ombre,
        shadowOpacity: 0.1,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 3 },
        elevation: 5,
    },
    prixLabel: { fontFamily: FONTS.regular, fontSize: 12, color: colors.texteDiscret },
    prix: { fontFamily: FONTS.extra, fontSize: 27, color: colors.texte },
    postuler: {
        backgroundColor: colors.terracotta,
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 999,
    },
    postulerTexte: { fontFamily: FONTS.bold, fontSize: 15, color: BLANC },
});