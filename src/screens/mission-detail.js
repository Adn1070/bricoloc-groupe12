import { useMemo, useState } from 'react';
import {
    View,
    Text,
    Image,
    FlatList,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
} from 'react-native';
import MapView, { Circle } from '../components/carte';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { trouverQuartier } from '../data/quartiers';
import { formaterDistance } from '../utils/distance';
import { ilYA } from '../utils/dates';
import Avatar from '../components/avatar';
import Badge from '../components/badge';
import Bouton from '../components/bouton';
import Coeur from '../components/coeur';
import Introuvable from '../components/introuvable';
import NoteClient from '../components/note-client';
import { ARDOISE, BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { useUtilisateur } from '../utilisateur';
import MissionDetailClient from './mission-detail-client';

// Détail d'une mission : vue client pour mes missions, sinon vue bricoleur (candidater)
// distanceKm : distance calculée sur l'accueil (optionnelle)
export default function MissionDetail({ missionId, distanceKm, nav }) {
    const { trouverMission } = useMissions();
    const mission = trouverMission(missionId);
    if (!mission) return <Introuvable onBack={nav.retour} />;
    if (mission.auteurId === 'moi') return <MissionDetailClient mission={mission} nav={nav} />;
    return <DetailBricoleur mission={{ ...mission, distanceKm }} nav={nav} />;
}

// Vue bricoleur : photos, infos, zone, client et bouton "Candidater"
function DetailBricoleur({ mission, nav }) {
    const { colors, isDark } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { roleActif } = useUtilisateur();
    const { estFavori, basculerFavori: basculerFavoriMission } = useMissions();
    const [photoActive, setPhotoActive] = useState(0);
    // Largeur réelle du carrousel (mesurée : sur ordinateur l'app est plus étroite que la fenêtre)
    const [width, setWidth] = useState(0);
    const favori = estFavori(mission);

    // Ma candidature à cette mission (si j'ai déjà candidaté)
    const maCandidature = mission.candidatures.find((c) => c.bricoleur.id === 'moi');
    const suisAccepte = mission.bricoleurAccepte?.id === 'moi';
    const ouverte = mission.statut === 'publiee' || mission.statut === 'en_candidature';
    const modeBricoleur = roleActif === 'bricoleur';

    // Coordonnées de la mission, sinon celles de son quartier (null si inconnu)
    const zone =
        mission.latitude != null && mission.longitude != null
            ? { latitude: mission.latitude, longitude: mission.longitude }
            : trouverQuartier(mission.quartier);

    // Favori : petit choc
    const basculerFavori = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        basculerFavoriMission(mission);
    };

    // Numéro de la photo affichée, mis à jour à la fin du glissement
    const changerPhoto = (evenement) => {
        if (width > 0) setPhotoActive(Math.round(evenement.nativeEvent.contentOffset.x / width));
    };

    // Puces d'information : durée, lieu, matériel
    const infos = [
        { icone: 'clock', texte: mission.duree },
        { icone: 'home', texte: 'À domicile' },
        { icone: 'tool', texte: mission.materiel === 'fourni' ? 'Pas de matériel requis' : 'Outils à apporter' },
    ];

    return (
        <View style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Carrousel de photos, avec retour, cœur et compteur par-dessus */}
                <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
                    {mission.photos.length > 0 ? (
                        <FlatList
                            data={mission.photos}
                            keyExtractor={(uri) => uri}
                            horizontal
                            pagingEnabled
                            showsHorizontalScrollIndicator={false}
                            onMomentumScrollEnd={changerPhoto}
                            renderItem={({ item }) => <Image source={{ uri: item }} style={[styles.photo, { width }]} />}
                        />
                    ) : (
                        <View style={[styles.photo, styles.photoVide]}>
                            <Feather name="image" size={44} color={colors.placeholderIcone} />
                        </View>
                    )}
                    <TouchableOpacity style={[styles.boutonRond, styles.retour, { top: insets.top + 8 }]} onPress={nav.retour}>
                        <Feather name="arrow-left" size={20} color={ARDOISE} />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.boutonRond, styles.coeur, { top: insets.top + 8 }]} onPress={basculerFavori}>
                        <Coeur plein={favori} couleur={favori ? JOUR.terracotta : ARDOISE} />
                    </TouchableOpacity>
                    {mission.photos.length > 1 && (
                        <View style={styles.compteur}>
                            <Text style={styles.compteurTexte}>
                                {photoActive + 1}/{mission.photos.length}
                            </Text>
                        </View>
                    )}
                </View>

                <View style={styles.contenu}>
                    {/* Titre, statut, lieu, distance, prix et date */}
                    <Text style={styles.titre}>{mission.titre}</Text>
                    <Badge statut={mission.statut} style={styles.badge} />
                    <View style={styles.infoLigne}>
                        <Feather name="map-pin" size={14} color={JOUR.terracotta} />
                        <Text style={styles.infoTexte}>
                            {mission.quartier}
                            {mission.distanceKm != null && ` · À ${formaterDistance(mission.distanceKm)} de toi`}
                        </Text>
                    </View>
                    <Text style={styles.prix}>{mission.prix} €</Text>
                    <View style={styles.infoLigne}>
                        <Feather name="calendar" size={14} color={colors.texteDiscret} />
                        <Text style={styles.infoTexte}>Publié {ilYA(mission.datePublication)}</Text>
                    </View>

                    {/* Description */}
                    <Text style={styles.sectionTitre}>Description</Text>
                    <Text style={styles.description}>{mission.description || 'Aucune description fournie.'}</Text>

                    {/* Puces d'information */}
                    <View style={styles.puces}>
                        {infos.map((info) => (
                            <View key={info.icone} style={styles.puce}>
                                <Feather name={info.icone} size={13} color={colors.texteSecondaire} />
                                <Text style={styles.puceTexte}>{info.texte}</Text>
                            </View>
                        ))}
                    </View>

                    {/* Zone approximative : un cercle de 600 m plutôt que l'adresse exacte */}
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
                                        radius={600}
                                        fillColor="rgba(224, 122, 62, 0.2)"
                                        strokeColor={colors.terracotta}
                                        strokeWidth={2}
                                    />
                                </MapView>
                            </View>
                            <Text style={styles.legendeZone}>
                                {"Zone approximative · l'adresse exacte se donne dans le chat, après acceptation"}
                            </Text>
                        </>
                    )}

                    {/* Carte du client, avec accès au chat */}
                    <View style={styles.client}>
                        {/* Toucher le client ouvre son profil (note et avis) */}
                        <TouchableOpacity
                            style={styles.clientPersonne}
                            disabled={!mission.client?.idServeur}
                            onPress={() =>
                                nav.ouvrir('profil-public', { utilisateurId: mission.client.idServeur, nom: mission.client.nom })
                            }
                            activeOpacity={0.7}
                        >
                            <Avatar nom={mission.client?.nom} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.clientNom}>{mission.client?.nom}</Text>
                                <Text style={styles.infoTexte}>
                                    Client · {mission.quartier}
                                    {mission.client?.idServeur ? ' · Voir le profil' : ''}
                                </Text>
                                {/* Note du client : utile avant de candidater */}
                                <NoteClient client={mission.client} />
                            </View>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.chat}
                            onPress={() => {
                                // Petit choc puis ouverture de la conversation avec le client
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                nav.ouvrirChat(mission.client?.nom, mission.titre, {
                                    missionIdServeur: mission.idServeur,
                                    autreIdServeur: mission.client?.idServeur,
                                });
                            }}
                        >
                            <Feather name="message-circle" size={18} color={BLANC} />
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>

            {/* Bas de l'écran : candidater, ou état de ma candidature */}
            <View style={[styles.barre, { paddingBottom: 12 }]}>
                {maCandidature ? (
                    <View style={styles.barreLigne}>
                        {/* Badge selon le statut de ma candidature (en attente, acceptée, refusée) */}
                        {maCandidature.statut === 'en_attente' ? (
                            <Badge statut="en_candidature" texte="En attente" />
                        ) : (
                            <Badge statut={maCandidature.statut} />
                        )}
                        {mission.etape === 'annulee' && !mission.litige ? (
                            <Text style={styles.annulee}>Mission annulée par le client</Text>
                        ) : suisAccepte ? (
                            <Bouton
                                titre="Suivre la mission"
                                compact
                                onPress={() => nav.ouvrir('suivi', { missionId: mission.id })}
                                style={{ flex: 1 }}
                            />
                        ) : (
                            <Bouton
                                titre="Voir ma candidature"
                                variante="secondaire"
                                compact
                                onPress={() => nav.ouvrir('ma-candidature', { missionId: mission.id })}
                                style={{ flex: 1 }}
                            />
                        )}
                    </View>
                ) : (
                    <>
                        <Bouton
                            titre="Candidater à cette mission"
                            onPress={() => nav.ouvrir('ma-candidature', { missionId: mission.id })}
                            desactive={!ouverte || !modeBricoleur}
                        />
                        {/* Candidater est réservé au mode bricoleur */}
                        {ouverte && !modeBricoleur && (
                            <Text style={styles.aide}>Passe en mode bricoleur (Profil) pour candidater.</Text>
                        )}
                    </>
                )}
            </View>
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    // Carrousel
    photo: { height: 268, backgroundColor: colors.placeholder },
    photoVide: { alignItems: 'center', justifyContent: 'center' },
    boutonRond: {
        position: 'absolute',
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
    retour: { left: 16 },
    coeur: { right: 16 },
    compteur: {
        position: 'absolute',
        right: 12,
        bottom: 12,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 10,
        paddingVertical: 2,
        paddingHorizontal: 8,
    },
    compteurTexte: { ...TYPO.petit, fontFamily: FONTS.semi, color: BLANC },
    // Infos
    contenu: { padding: 16 },
    titre: { ...TYPO.h1, lineHeight: 30, color: colors.texte },
    badge: { marginTop: 8 },
    infoLigne: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
    infoTexte: { ...TYPO.petit, color: colors.texteDiscret },
    prix: { fontFamily: FONTS.bold, fontSize: 22, color: colors.texte, marginTop: 8 },
    sectionTitre: { ...TYPO.h2, color: colors.texte, marginTop: 24, marginBottom: 8 },
    description: { ...TYPO.texte, lineHeight: 23, color: colors.texteSecondaire },
    puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
    puce: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 999,
    },
    puceTexte: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire },
    carteZone: { height: 160, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.bordure },
    legendeZone: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 8 },
    // Carte du client
    clientPersonne: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
    client: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.bordure,
        padding: 16,
        marginTop: 24,
    },
    clientNom: { ...TYPO.h3, color: colors.texte },
    chat: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.vert,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Barre du bas
    barre: {
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.bordure,
        paddingHorizontal: 16,
        paddingTop: 12,
    },
    barreLigne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    annulee: { ...TYPO.texte, flex: 1, color: colors.texteSecondaire },
    aide: { ...TYPO.petit, color: colors.texteDiscret, textAlign: 'center', marginTop: 8 },
});
