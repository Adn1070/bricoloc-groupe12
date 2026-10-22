import { useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    FlatList,
    Image,
    TouchableOpacity,
    Keyboard,
    Linking,
    Animated,
    StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { STATUT_LABELS } from '../data/missions';
import { trouverQuartier } from '../data/quartiers';
import { distanceKm, formaterDistance } from '../utils/distance';
import { normaliser } from '../utils/texte';
import { ARDOISE, BLANC, FONTS, STATUT_STYLE, useTheme } from '../theme';

const FILTRES = [
    { key: 'toutes', label: 'Toutes' },
    { key: 'publiee', label: 'Disponible' },
    { key: 'en_cours', label: 'En cours' },
    { key: 'terminee', label: 'Terminée' },
];

const TRIS = [
    { key: 'proches', label: 'Plus proches' },
    { key: 'recentes', label: 'Récentes' },
    { key: 'prix_croissant', label: 'Prix croissant' },
    { key: 'prix_decroissant', label: 'Prix décroissant' },
];

// Apparition discrète d'une carte : fondu + léger glissement vers le haut (250 ms)
function Apparition({ children }) {
    const [progression] = useState(() => new Animated.Value(0));

    useEffect(() => {
        Animated.timing(progression, { toValue: 1, duration: 250, useNativeDriver: true }).start();
    }, [progression]);

    const translateY = progression.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
    return <Animated.View style={{ opacity: progression, transform: [{ translateY }] }}>{children}</Animated.View>;
}

export default function HomeScreen({ missions = [], onSelectMission }) {
    const { colors, isDark, basculer } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const [filtre, setFiltre] = useState('toutes');
    const [favoris, setFavoris] = useState([]);
    const [recherche, setRecherche] = useState('');
    const [tri, setTri] = useState('recentes');
    const [position, setPosition] = useState(null);
    const [permissionRefusee, setPermissionRefusee] = useState(false);

    // Localisation automatique, une seule fois à l'ouverture de l'écran
    useEffect(() => {
        let ecranOuvert = true;
        let premierePosition = true;

        // Garde la position et, la première fois, trie par "Plus proches"
        const enregistrerPosition = (coords) => {
            if (!ecranOuvert) return;
            setPosition({ latitude: coords.latitude, longitude: coords.longitude });
            if (premierePosition) {
                premierePosition = false;
                setTri('proches');
            }
        };

        const localiser = async () => {
            // try/catch : une erreur de localisation ne doit jamais planter l'app
            try {
                const { status } = await Location.requestForegroundPermissionsAsync();
                if (status !== 'granted') {
                    // Permission refusée : l'app marche simplement sans distances
                    if (ecranOuvert) setPermissionRefusee(true);
                    return;
                }

                // Dernière position connue : rapide, pour afficher tout de suite
                const derniere = await Location.getLastKnownPositionAsync();
                if (derniere) enregistrerPosition(derniere.coords);

                // Position actuelle, plus précise (à ~100 m près)
                const actuelle = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced,
                });
                enregistrerPosition(actuelle.coords);
            } catch (erreur) {
                console.log('Localisation indisponible :', erreur);
            }
        };

        localiser();

        // Si on quitte l'écran avant la fin, on ne met plus l'état à jour
        return () => {
            ecranOuvert = false;
        };
    }, []);

    // Ajoute à chaque mission sa distance (null si position ou quartier inconnu)
    const missionsAvecDistance = missions.map((m) => {
        // Coordonnées précises de la mission si elles existent, sinon celles du quartier
        const coordsMission =
            m.latitude != null && m.longitude != null
                ? { latitude: m.latitude, longitude: m.longitude }
                : trouverQuartier(m.quartier);
        const distance =
            position && coordsMission
                ? distanceKm(position.latitude, position.longitude, coordsMission.latitude, coordsMission.longitude)
                : null;
        return { ...m, distanceKm: distance };
    });

    // 1. Filtre par statut + recherche (titre, description, quartier)
    const motCle = normaliser(recherche.trim());
    const missionsFiltrees = missionsAvecDistance.filter((m) => {
        const bonStatut = filtre === 'toutes' || m.statut === filtre;
        const texteMission = normaliser(`${m.titre} ${m.description || ''} ${m.quartier}`);
        return bonStatut && texteMission.includes(motCle);
    });

    // 2. Tri sur une copie du tableau ("Récentes" garde l'ordre d'origine)
    const missionsAffichees = [...missionsFiltrees];
    if (tri === 'prix_croissant') {
        missionsAffichees.sort((a, b) => a.prix - b.prix);
    } else if (tri === 'prix_decroissant') {
        missionsAffichees.sort((a, b) => b.prix - a.prix);
    } else if (tri === 'proches') {
        // Les missions sans distance vont à la fin
        missionsAffichees.sort((a, b) => {
            if (a.distanceKm === null && b.distanceKm === null) return 0;
            if (a.distanceKm === null) return 1;
            if (b.distanceKm === null) return -1;
            return a.distanceKm - b.distanceKm;
        });
    }

    // "Plus proches" n'apparaît que si on connaît la position
    const trisVisibles = position ? TRIS : TRIS.filter((t) => t.key !== 'proches');

    const basculerFavori = (id) => {
        // Petit choc quand on ajoute ou retire un favori
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setFavoris(favoris.includes(id) ? favoris.filter((f) => f !== id) : [...favoris, id]);
    };

    const changerFiltre = (cle) => {
        // Vibration de sélection au changement de filtre
        Haptics.selectionAsync();
        setFiltre(cle);
    };

    const changerTri = (cle) => {
        // Vibration de sélection au changement de tri
        Haptics.selectionAsync();
        setTri(cle);
    };

    const changerTheme = () => {
        // Petit choc au passage jour / nuit
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        basculer();
    };

    const entete = (
        <View>
            <View style={styles.entete}>
                <View>
                    <Text style={styles.bonjour}>Bonjour Adnane</Text>
                    <Text style={styles.titre}>Près de chez vous</Text>
                </View>
                <View style={styles.enteteDroite}>
                    <TouchableOpacity style={styles.boutonTheme} onPress={changerTheme}>
                        <Feather name={isDark ? 'sun' : 'moon'} size={19} color={colors.texte} />
                    </TouchableOpacity>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarTexte}>A</Text>
                    </View>
                </View>
            </View>

            {/* Barre de recherche */}
            <View style={styles.recherche}>
                <Feather name="search" size={17} color={colors.texteDiscret} />
                <TextInput
                    style={styles.rechercheInput}
                    value={recherche}
                    onChangeText={setRecherche}
                    placeholder="Rechercher une mission ou un quartier"
                    placeholderTextColor={colors.texteDiscret}
                    autoCorrect={false}
                    // "Rechercher" ferme le clavier
                    returnKeyType="search"
                    onSubmitEditing={Keyboard.dismiss}
                />
                {recherche.length > 0 && (
                    <TouchableOpacity onPress={() => setRecherche('')} hitSlop={10}>
                        <Feather name="x" size={17} color={colors.texteDiscret} />
                    </TouchableOpacity>
                )}
            </View>

            {/* Permission refusée : lien discret vers les réglages de l'app */}
            {permissionRefusee && (
                <TouchableOpacity style={styles.localisation} onPress={() => Linking.openSettings()}>
                    <Feather name="map-pin" size={13} color={colors.texteDiscret} />
                    <Text style={styles.localisationTexte}>
                        Active la localisation pour voir les missions proches de toi
                    </Text>
                </TouchableOpacity>
            )}

            {/* Filtres par statut */}
            <View style={styles.filtres}>
                {FILTRES.map((f) => {
                    const actif = filtre === f.key;
                    return (
                        <TouchableOpacity
                            key={f.key}
                            onPress={() => changerFiltre(f.key)}
                            style={[styles.pilule, actif && styles.piluleActive]}
                        >
                            <Text style={[styles.piluleTexte, actif && styles.piluleTexteActif]}>{f.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* Pilules de tri */}
            <View style={styles.tris}>
                {trisVisibles.map((t) => {
                    const actif = tri === t.key;
                    return (
                        <TouchableOpacity
                            key={t.key}
                            onPress={() => changerTri(t.key)}
                            style={[styles.piluleTri, actif && styles.piluleActive]}
                        >
                            <Text style={[styles.piluleTriTexte, actif && styles.piluleTexteActif]}>{t.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );

    const renderItem = ({ item }) => {
        const statut = STATUT_STYLE[item.statut] || STATUT_STYLE.publiee;
        const estFavori = favoris.includes(item.id);

        return (
            <Apparition>
                <TouchableOpacity
                    style={styles.carte}
                    activeOpacity={0.9}
                    onPress={() => onSelectMission(item)}
                >
                    <View style={styles.photoZone}>
                        {item.photo ? (
                            <Image source={{ uri: item.photo }} style={styles.photo} />
                        ) : (
                            <Feather name="image" size={34} color={colors.placeholderIcone} />
                        )}

                        <View style={[styles.statut, { backgroundColor: statut.bg }]}>
                            <Text style={[styles.statutTexte, { color: statut.color }]}>
                                {STATUT_LABELS[item.statut]}
                            </Text>
                        </View>

                        <TouchableOpacity style={styles.coeur} onPress={() => basculerFavori(item.id)}>
                            <Feather
                                name="heart"
                                size={17}
                                color={estFavori ? colors.rouge : ARDOISE}
                            />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.corps}>
                        <Text style={styles.missionTitre}>{item.titre}</Text>
                        <View style={styles.lieuRow}>
                            <Feather name="map-pin" size={12} color={colors.texteDiscret} />
                            <Text style={styles.lieu}>
                                {item.quartier}
                                {/* Distance seulement si elle est connue */}
                                {item.distanceKm !== null && ` · ${formaterDistance(item.distanceKm)}`} · {item.client}
                            </Text>
                        </View>
                        <View style={styles.basRow}>
                            <Text style={styles.prix}>{item.prix} €</Text>
                            <View style={styles.voir}>
                                <Text style={styles.voirTexte}>Voir</Text>
                            </View>
                        </View>
                    </View>
                </TouchableOpacity>
            </Apparition>
        );
    };

    return (
        <FlatList
            style={styles.liste}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 24 }}
            data={missionsAffichees}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            ListHeaderComponent={entete}
            ListEmptyComponent={
                missions.length === 0 ? (
                    // Aucune mission du tout : invitation à publier la première
                    <View style={styles.accueilVide}>
                        <View style={styles.accueilVideIcone}>
                            <Feather name="tool" size={26} color={colors.terracotta} />
                        </View>
                        <Text style={styles.accueilVideTitre}>Un coup de main, près de chez vous !</Text>
                        <Text style={styles.accueilVideTexte}>
                            Personne n&apos;a encore rien publié par ici. Lance-toi avec la première mission depuis l&apos;onglet Publier.
                        </Text>
                    </View>
                ) : (
                    // Des missions existent, mais aucune ne passe les filtres
                    <Text style={styles.vide}>Aucune mission ne correspond à ta recherche.</Text>
                )
            }
            // Le clavier se ferme quand on fait glisser, les boutons restent cliquables
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
        />
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    liste: { flex: 1, backgroundColor: colors.fond },
    entete: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    bonjour: { fontFamily: FONTS.regular, fontSize: 13, color: colors.texteDiscret },
    titre: { fontFamily: FONTS.extra, fontSize: 25, letterSpacing: -0.8, color: colors.texte },
    enteteDroite: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    boutonTheme: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.terracotta,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarTexte: { fontFamily: FONTS.bold, fontSize: 17, color: BLANC },
    recherche: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.surface,
        borderRadius: 999,
        paddingHorizontal: 16,
        marginBottom: 12,
    },
    rechercheInput: {
        flex: 1,
        paddingVertical: 12,
        fontFamily: FONTS.regular,
        fontSize: 14,
        color: colors.texte,
    },
    localisation: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: -4,
        marginBottom: 12,
        paddingHorizontal: 4,
    },
    localisationTexte: { flex: 1, fontFamily: FONTS.medium, fontSize: 12, color: colors.texteDiscret },
    filtres: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
    tris: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
    piluleTri: {
        backgroundColor: colors.surface,
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 999,
    },
    piluleTriTexte: { fontFamily: FONTS.semi, fontSize: 12, color: colors.texteSecondaire },
    pilule: {
        backgroundColor: colors.surface,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 999,
    },
    piluleActive: { backgroundColor: colors.boutonFond },
    piluleTexte: { fontFamily: FONTS.semi, fontSize: 13, color: colors.texteSecondaire },
    piluleTexteActif: { color: colors.boutonTexte },
    carte: {
        backgroundColor: colors.surface,
        borderRadius: 22,
        overflow: 'hidden',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: colors.bordure,
    },
    photoZone: {
        height: 124,
        backgroundColor: colors.placeholder,
        alignItems: 'center',
        justifyContent: 'center',
    },
    photo: { width: '100%', height: '100%' },
    statut: {
        position: 'absolute',
        left: 12,
        bottom: 10,
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 999,
    },
    statutTexte: { fontFamily: FONTS.bold, fontSize: 11 },
    coeur: {
        position: 'absolute',
        top: 10,
        right: 10,
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: 'rgba(255,255,255,0.92)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    corps: { padding: 16 },
    missionTitre: { fontFamily: FONTS.bold, fontSize: 17, color: colors.texte },
    lieuRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
    lieu: { fontFamily: FONTS.regular, fontSize: 12, color: colors.texteDiscret },
    basRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 12,
    },
    prix: { fontFamily: FONTS.extra, fontSize: 20, color: colors.texte },
    voir: {
        backgroundColor: colors.terracottaPale,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 999,
    },
    voirTexte: { fontFamily: FONTS.bold, fontSize: 12, color: colors.terracottaTexte },
    accueilVide: { alignItems: 'center', paddingHorizontal: 24, marginTop: 32 },
    accueilVideIcone: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: colors.terracottaPale,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    accueilVideTitre: {
        fontFamily: FONTS.extra,
        fontSize: 20,
        letterSpacing: -0.5,
        color: colors.texte,
        textAlign: 'center',
    },
    accueilVideTexte: {
        fontFamily: FONTS.regular,
        fontSize: 14,
        lineHeight: 21,
        color: colors.texteSecondaire,
        textAlign: 'center',
        marginTop: 8,
    },
    vide: {
        fontFamily: FONTS.regular,
        fontSize: 14,
        color: colors.texteDiscret,
        textAlign: 'center',
        marginTop: 32,
    },
});