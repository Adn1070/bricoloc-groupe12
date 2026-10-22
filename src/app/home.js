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
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { trouverQuartier } from '../data/quartiers';
import { distanceKm, formaterDistance } from '../utils/distance';
import { normaliser } from '../utils/texte';
import Badge from '../components/badge';
import PanneauBas from '../components/panneau-bas';
import { BLANC, FONTS, JOUR, STATUTS_COULEURS, TYPO, useTheme } from '../theme';
import { useUtilisateur } from '../utilisateur';

// Tris proposés dans le panneau "sliders"
const TRIS = [
    { key: 'proches', label: 'Plus proches' },
    { key: 'recentes', label: 'Récentes' },
    { key: 'prix_croissant', label: 'Prix croissant' },
    { key: 'prix_decroissant', label: 'Prix décroissant' },
];

// Rayons proposés (null = toute la ville)
const RAYONS = [
    { valeur: 1, label: '1 km' },
    { valeur: 3, label: '3 km' },
    { valeur: 5, label: '5 km' },
    { valeur: 10, label: '10 km' },
    { valeur: null, label: 'Toute la ville' },
];

// Tranches de prix du menu "Prix"
const PRIX = [
    { key: 'tous', label: 'Tous les prix', test: () => true },
    { key: 'moins_20', label: 'Moins de 20 €', test: (p) => p < 20 },
    { key: '20_50', label: '20 à 50 €', test: (p) => p >= 20 && p <= 50 },
    { key: 'plus_50', label: 'Plus de 50 €', test: (p) => p > 50 },
];

// Seules les missions encore ouvertes apparaissent à l'accueil
const STATUTS_OUVERTS = ['publiee', 'en_candidature'];

// Quartier de l'utilisateur pour la puce "Mon quartier"
const QUARTIER_PAR_DEFAUT = 'Ixelles';

// Apparition discrète d'une carte : fondu + léger glissement vers le haut (250 ms)
function Apparition({ children }) {
    const [progression] = useState(() => new Animated.Value(0));

    useEffect(() => {
        Animated.timing(progression, { toValue: 1, duration: 250, useNativeDriver: true }).start();
    }, [progression]);

    const translateY = progression.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
    return <Animated.View style={{ opacity: progression, transform: [{ translateY }] }}>{children}</Animated.View>;
}

// Cœur Feather dessiné en SVG pour pouvoir le remplir quand la mission est en favori
function Coeur({ plein, couleur, taille = 20 }) {
    return (
        <Svg width={taille} height={taille} viewBox="0 0 24 24">
            <Path
                d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
                stroke={plein ? JOUR.rouge : couleur}
                fill={plein ? JOUR.rouge : 'none'}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}

export default function HomeScreen({ missions = [], onSelectMission }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { utilisateur, roleActif } = useUtilisateur();
    const [favoris, setFavoris] = useState([]);
    const [recherche, setRecherche] = useState('');
    const [tri, setTri] = useState('recentes');
    const [position, setPosition] = useState(null);
    const [permissionRefusee, setPermissionRefusee] = useState(false);
    // Filtres : zone ('tous' | 'quartier' | 'rayon'), rayon en km et tranche de prix
    const [zone, setZone] = useState('tous');
    const [rayon, setRayon] = useState(5);
    const [prix, setPrix] = useState('tous');
    // Panneaux et menus ouverts
    const [panneauTri, setPanneauTri] = useState(false);
    const [panneauRayon, setPanneauRayon] = useState(false);
    const [menuPrix, setMenuPrix] = useState(false);
    const [aideRayon, setAideRayon] = useState(false);

    // Prénom = premier mot du nom ; quartier de l'utilisateur
    const prenom = (utilisateur?.nom ?? '').trim().split(' ')[0];
    const monQuartier = utilisateur?.quartier ?? QUARTIER_PAR_DEFAUT;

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

    // 1. Filtres : missions ouvertes, recherche, zone et prix
    const motCle = normaliser(recherche.trim());
    const tranchePrix = PRIX.find((p) => p.key === prix) ?? PRIX[0];
    const missionsFiltrees = missionsAvecDistance.filter((m) => {
        // Seulement les missions ouvertes
        if (!STATUTS_OUVERTS.includes(m.statut)) return false;
        // En mode bricoleur, on ne voit pas ses propres missions
        if (roleActif === 'bricoleur' && m.auteurId === 'moi') return false;
        // Recherche sans accents (titre, description, quartier)
        const texteMission = normaliser(`${m.titre} ${m.description || ''} ${m.quartier}`);
        if (!texteMission.includes(motCle)) return false;
        // Zone : mon quartier, ou dans le rayon choisi
        if (zone === 'quartier' && normaliser(m.quartier) !== normaliser(monQuartier)) return false;
        if (zone === 'rayon' && rayon !== null && (m.distanceKm === null || m.distanceKm > rayon)) return false;
        // Tranche de prix
        return tranchePrix.test(m.prix);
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

    // Textes du lieu et du rayon ("Ma position, 5 km")
    const texteRayon = rayon === null ? 'toute la ville' : `${rayon} km`;
    const texteLieu = `${position ? 'Ma position' : 'Bruxelles'}, ${texteRayon}`;

    const basculerFavori = (id) => {
        // Petit choc quand on ajoute ou retire un favori
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setFavoris(favoris.includes(id) ? favoris.filter((f) => f !== id) : [...favoris, id]);
    };

    // Puces de zone : vibration de sélection, "Tous" remet aussi le prix à zéro
    const changerZone = (cle) => {
        Haptics.selectionAsync();
        setAideRayon(false);
        setMenuPrix(false);
        setZone(cle);
        if (cle === 'tous') setPrix('tous');
    };

    // Puce rayon : grisée sans position, un appui affiche une aide
    const appuyerRayon = () => {
        if (!position) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            setAideRayon(true);
            return;
        }
        changerZone('rayon');
    };

    // Menu "Prix" : ouverture / choix d'une tranche
    const ouvrirMenuPrix = () => {
        Haptics.selectionAsync();
        setAideRayon(false);
        setMenuPrix(!menuPrix);
    };
    const choisirPrix = (cle) => {
        Haptics.selectionAsync();
        setPrix(cle);
        setMenuPrix(false);
    };

    // Tri choisi dans le panneau : vibration puis fermeture
    const changerTri = (cle) => {
        Haptics.selectionAsync();
        setTri(cle);
        setPanneauTri(false);
    };

    // Rayon choisi dans le panneau : vibration puis fermeture
    const changerRayon = (valeur) => {
        Haptics.selectionAsync();
        setRayon(valeur);
        setPanneauRayon(false);
    };

    // Une puce de filtre (active en orange)
    const puce = (cle, label, actif, onPress, { grisee = false, chevron = false } = {}) => (
        <TouchableOpacity
            key={cle}
            onPress={onPress}
            style={[styles.puce, actif && styles.puceActive, grisee && styles.puceGrisee]}
            activeOpacity={0.85}
        >
            <Text style={[styles.puceTexte, actif && styles.puceTexteActif]}>{label}</Text>
            {chevron && <Feather name="chevron-down" size={14} color={actif ? BLANC : colors.texteSecondaire} />}
        </TouchableOpacity>
    );

    const prixLabel = prix === 'tous' ? 'Prix' : tranchePrix.label;

    const entete = (
        <View>
            {/* Salutation + bouton du panneau de tri */}
            <View style={styles.entete}>
                <Text style={styles.titre} numberOfLines={1}>Bonjour {prenom} !</Text>
                <TouchableOpacity style={styles.boutonRond} onPress={() => setPanneauTri(true)}>
                    <Feather name="sliders" size={19} color={colors.texte} />
                </TouchableOpacity>
            </View>

            {/* Lieu et rayon, avec le lien "Modifier" */}
            <View style={styles.lieuLigne}>
                <Feather name="map-pin" size={14} color={JOUR.terracotta} />
                <Text style={styles.lieuTexte} numberOfLines={1}>
                    Missions autour de vous <Text style={styles.lieuGras}>{texteLieu}</Text>
                </Text>
                <TouchableOpacity onPress={() => setPanneauRayon(true)} hitSlop={8}>
                    <Text style={styles.modifier}>Modifier</Text>
                </TouchableOpacity>
            </View>

            {/* Barre de recherche */}
            <View style={styles.recherche}>
                <Feather name="search" size={17} color={colors.texteDiscret} />
                <TextInput
                    style={styles.rechercheInput}
                    value={recherche}
                    onChangeText={setRecherche}
                    placeholder="Rechercher une mission, un quartier…"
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
                    <Text style={styles.aideTexte}>
                        Active la localisation pour voir les missions proches de toi
                    </Text>
                </TouchableOpacity>
            )}

            {/* Puces de filtre */}
            <View style={styles.puces}>
                {puce('tous', 'Tous', zone === 'tous' && prix === 'tous', () => changerZone('tous'))}
                {puce('quartier', 'Mon quartier', zone === 'quartier', () => changerZone('quartier'))}
                {puce('rayon', rayon === null ? 'Toute la ville' : `< ${rayon} km`, zone === 'rayon', appuyerRayon, {
                    grisee: !position,
                })}
                {puce('prix', prixLabel, prix !== 'tous', ouvrirMenuPrix, { chevron: true })}
            </View>

            {/* Aide quand la puce rayon est grisée */}
            {aideRayon && (
                <Text style={[styles.aideTexte, styles.aideRayon]}>
                    Active la localisation pour filtrer les missions par distance.
                </Text>
            )}

            {/* Petit menu des tranches de prix */}
            {menuPrix && (
                <View style={styles.menuPrix}>
                    {PRIX.map((p) => (
                        <TouchableOpacity key={p.key} style={styles.menuLigne} onPress={() => choisirPrix(p.key)}>
                            <Text style={[styles.menuTexte, prix === p.key && styles.menuTexteActif]}>{p.label}</Text>
                            {prix === p.key && <Feather name="check" size={16} color={JOUR.terracotta} />}
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );

    // Carte de mission en ligne : photo à gauche, infos à droite
    const renderItem = ({ item }) => {
        const estFavori = favoris.includes(item.id);
        // Nombre de candidatures (tableau ou nombre selon les données)
        const nbCandidatures = Array.isArray(item.candidatures) ? item.candidatures.length : item.candidatures ?? 0;

        return (
            <Apparition>
                <TouchableOpacity style={styles.carte} activeOpacity={0.9} onPress={() => onSelectMission(item)}>
                    <View style={styles.photoZone}>
                        {item.photo ? (
                            <Image source={{ uri: item.photo }} style={styles.photo} />
                        ) : (
                            <Feather name="image" size={26} color={colors.placeholderIcone} />
                        )}
                    </View>

                    <View style={styles.corps}>
                        {/* Titre + cœur favori */}
                        <View style={styles.hautRow}>
                            <Text style={styles.missionTitre} numberOfLines={2}>{item.titre}</Text>
                            <TouchableOpacity onPress={() => basculerFavori(item.id)} hitSlop={10}>
                                <Coeur plein={estFavori} couleur={colors.texteDiscret} />
                            </TouchableOpacity>
                        </View>

                        {/* Quartier et distance si elle est connue */}
                        <View style={styles.lieuRow}>
                            <Feather name="map-pin" size={12} color={colors.texteDiscret} />
                            <Text style={styles.lieu} numberOfLines={1}>
                                {item.quartier}
                                {item.distanceKm !== null && ` · ${formaterDistance(item.distanceKm)}`}
                            </Text>
                        </View>

                        {/* Prix + badge (candidatures, sinon statut) */}
                        <View style={styles.basRow}>
                            <Text style={styles.prix}>{item.prix} €</Text>
                            {nbCandidatures > 0 ? (
                                <Badge
                                    texte={`${nbCandidatures} candidature${nbCandidatures > 1 ? 's' : ''}`}
                                    fond={STATUTS_COULEURS.en_candidature.fond}
                                    couleur={STATUTS_COULEURS.en_candidature.texte}
                                />
                            ) : (
                                <Badge statut={item.statut} />
                            )}
                        </View>
                    </View>
                </TouchableOpacity>
            </Apparition>
        );
    };

    return (
        <View style={styles.liste}>
            <FlatList
                contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 96 }}
                data={missionsAffichees}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                ListHeaderComponent={entete}
                ListEmptyComponent={
                    // Aucune mission ne passe les filtres
                    <View style={styles.vide}>
                        <View style={styles.videIcone}>
                            <Feather name="search" size={26} color={JOUR.terracotta} />
                        </View>
                        <Text style={styles.videTitre}>Aucune mission ne correspond</Text>
                        <Text style={styles.videTexte}>Essaie un autre filtre ou un rayon plus grand.</Text>
                    </View>
                }
                // Le clavier se ferme quand on fait glisser, les boutons restent cliquables
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
            />

            {/* Panneau de tri */}
            <PanneauBas visible={panneauTri} titre="Trier les missions" onClose={() => setPanneauTri(false)}>
                {trisVisibles.map((t) => (
                    <TouchableOpacity key={t.key} style={styles.menuLigne} onPress={() => changerTri(t.key)}>
                        <Text style={[styles.menuTexte, tri === t.key && styles.menuTexteActif]}>{t.label}</Text>
                        {tri === t.key && <Feather name="check" size={18} color={JOUR.terracotta} />}
                    </TouchableOpacity>
                ))}
            </PanneauBas>

            {/* Panneau du rayon de recherche */}
            <PanneauBas visible={panneauRayon} titre="Rayon de recherche" onClose={() => setPanneauRayon(false)}>
                <View style={styles.puces}>
                    {RAYONS.map((r) => puce(r.label, r.label, rayon === r.valeur, () => changerRayon(r.valeur)))}
                </View>
            </PanneauBas>
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    liste: { flex: 1, backgroundColor: colors.fond },
    // En-tête
    entete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    titre: { ...TYPO.h1, flex: 1, color: colors.texte },
    boutonRond: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        alignItems: 'center',
        justifyContent: 'center',
    },
    lieuLigne: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, marginBottom: 16 },
    lieuTexte: { ...TYPO.petit, flex: 1, color: colors.texteDiscret },
    lieuGras: { fontFamily: FONTS.bold, color: colors.texte },
    modifier: { ...TYPO.petit, fontFamily: FONTS.semi, color: JOUR.terracotta },
    // Recherche
    recherche: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 10,
        paddingHorizontal: 16,
        marginBottom: 12,
    },
    rechercheInput: { flex: 1, paddingVertical: 12, ...TYPO.texte, color: colors.texte },
    localisation: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -4, marginBottom: 12, paddingHorizontal: 4 },
    aideTexte: { flex: 1, ...TYPO.petit, color: colors.texteDiscret },
    aideRayon: { marginTop: -4, marginBottom: 12, paddingHorizontal: 4 },
    // Puces de filtre
    puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
    puce: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 999,
    },
    puceActive: { backgroundColor: JOUR.terracotta, borderColor: JOUR.terracotta },
    puceGrisee: { opacity: 0.45 },
    puceTexte: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire },
    puceTexteActif: { color: BLANC },
    // Menus (prix et tri)
    menuPrix: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 14,
        paddingHorizontal: 16,
        marginTop: -8,
        marginBottom: 16,
    },
    menuLigne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
    menuTexte: { ...TYPO.texte, color: colors.texte },
    menuTexteActif: { fontFamily: FONTS.semi, color: JOUR.terracotta },
    // Carte de mission en ligne
    carte: {
        flexDirection: 'row',
        gap: 12,
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.bordure,
        padding: 12,
        marginBottom: 12,
    },
    photoZone: {
        width: 84,
        height: 84,
        borderRadius: 10,
        overflow: 'hidden',
        backgroundColor: colors.placeholder,
        alignItems: 'center',
        justifyContent: 'center',
    },
    photo: { width: '100%', height: '100%' },
    corps: { flex: 1, justifyContent: 'space-between' },
    hautRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    missionTitre: { ...TYPO.h3, flex: 1, lineHeight: 21, color: colors.texte },
    lieuRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
    lieu: { ...TYPO.petit, flex: 1, color: colors.texteDiscret },
    basRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
    prix: { fontFamily: FONTS.bold, fontSize: 18, color: colors.texte },
    // État vide
    vide: { alignItems: 'center', paddingHorizontal: 24, marginTop: 32 },
    videIcone: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: colors.terracottaPale,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    videTitre: { ...TYPO.h3, color: colors.texte, textAlign: 'center' },
    videTexte: { ...TYPO.petit, color: colors.texteSecondaire, textAlign: 'center', marginTop: 4 },
});
