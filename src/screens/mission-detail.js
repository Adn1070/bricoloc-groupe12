import { useMemo } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import MapView, { Circle } from 'react-native-maps';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { trouverQuartier } from '../data/quartiers';
import { formaterDistance } from '../utils/distance';
import { envoyerNotification } from '../utils/notifications';
import Badge from '../components/badge';
import Bouton from '../components/bouton';
import { ARDOISE, BLANC, FONTS, TYPO, initiales, useTheme } from '../theme';
import { useMissions } from '../missions';
import MissionDetailClient from './mission-detail-client';

// Détail d'une mission : vue client pour mes missions, sinon vue bricoleur (postuler)
// distanceKm : distance calculée sur l'accueil (optionnelle)
export default function MissionDetail({ missionId, distanceKm, nav }) {
    const { trouverMission } = useMissions();
    const mission = trouverMission(missionId);
    if (!mission) return null;
    if (mission.auteurId === 'moi') return <MissionDetailClient mission={mission} nav={nav} />;
    return <DetailBricoleur mission={{ ...mission, distanceKm }} nav={nav} />;
}

// Vue bricoleur : description, zone et bouton Postuler
function DetailBricoleur({ mission, nav }) {
    const { colors, isDark } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const peutPostuler = mission.statut === 'publiee' || mission.statut === 'en_candidature';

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
            `${mission.client?.nom} a accepté ta candidature pour « ${mission.titre} ».`,
            8
        );
    };

    return (
        <View style={styles.container}>
            <TouchableOpacity style={[styles.retour, { top: insets.top + 8 }]} onPress={nav.retour}>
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
                    {/* Badge de statut du design system */}
                    <Badge statut={mission.statut} />

                    <Text style={styles.titre}>{mission.titre}</Text>

                    <View style={styles.vendeur}>
                        <View style={styles.vendeurAvatar}>
                            <Text style={styles.vendeurInitiales}>{initiales(mission.client?.nom)}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.vendeurNom}>{mission.client?.nom}</Text>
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
                                nav.ouvrirChat(mission.client?.nom, mission.titre);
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
                {/* Bouton du design system, désactivé si la mission n'est plus disponible */}
                <Bouton
                    titre={peutPostuler ? 'Postuler' : 'Indisponible'}
                    onPress={postuler}
                    desactive={!peutPostuler}
                    style={styles.postuler}
                />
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
    // Typo du design system : titre d'écran h1, sections h2
    titre: {
        ...TYPO.h1,
        lineHeight: 30,
        color: colors.texte,
        marginTop: 12,
    },
    vendeur: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.bordure,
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
    vendeurNom: { ...TYPO.h3, color: colors.texte },
    vendeurLieu: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 4 },
    chat: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.vert,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sectionTitre: {
        ...TYPO.h2,
        color: colors.texte,
        marginTop: 24,
        marginBottom: 8,
    },
    description: {
        ...TYPO.texte,
        lineHeight: 23,
        color: colors.texteSecondaire,
    },
    carteZone: { height: 160, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.bordure },
    legendeZone: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 8 },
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
        gap: 16,
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.bordure,
        marginHorizontal: 12,
        marginBottom: 12,
        paddingVertical: 12,
        paddingLeft: 16,
        paddingRight: 12,
    },
    prixLabel: { ...TYPO.petit, color: colors.texteDiscret },
    prix: { fontFamily: FONTS.extra, fontSize: 27, color: colors.texte },
    // Le bouton prend la place restante à droite du prix
    postuler: { flex: 1, alignSelf: 'auto' },
});