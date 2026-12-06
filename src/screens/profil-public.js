import { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../components/avatar';
import Coeur from '../components/coeur';
import EnTete from '../components/en-tete';
import Etoile from '../components/etoile';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';
import { ROLE_LABELS, useUtilisateur } from '../utilisateur';
import { basculerFavoriApi, profilPublicApi } from '../services/api';
import { ilYA } from '../utils/dates';

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// Note sur 5 avec une virgule (« 4,5 »)
const note = (n) => n.toFixed(1).replace('.', ',');

// Profil d'une autre personne (bricoleur ou client) : infos, note, avis reçus, favori
export default function ProfilPublicScreen({ utilisateurId, nom, nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { jeton, utilisateur } = useUtilisateur();
    const [profil, setProfil] = useState(null);
    const [erreur, setErreur] = useState(null);
    const [envoiFavori, setEnvoiFavori] = useState(false);
    const estMoi = utilisateurId === utilisateur?.idServeur;

    // Chargement du profil depuis le serveur (utilisateurs.php)
    useEffect(() => {
        let actif = true;
        profilPublicApi(utilisateurId, jeton)
            .then((p) => actif && setProfil(p))
            .catch((e) => actif && setErreur(e.message));
        return () => {
            actif = false;
        };
    }, [utilisateurId, jeton]);

    // Cœur : ajoute ou retire le bricoleur des favoris
    const basculerFavori = async () => {
        if (envoiFavori) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setEnvoiFavori(true);
        setProfil((p) => ({ ...p, favori: !p.favori }));
        try {
            const favori = await basculerFavoriApi(utilisateurId, jeton);
            setProfil((p) => ({ ...p, favori }));
        } catch (e) {
            setProfil((p) => ({ ...p, favori: !p.favori }));
            setErreur(e.message);
        } finally {
            setEnvoiFavori(false);
        }
    };

    // Favori seulement pour quelqu'un qui fait des missions (bricoleur ou les deux)
    const peutEtreFavori = profil && !estMoi && profil.role !== 'client';
    const depuis = profil?.membreDepuis
        ? `${MOIS[profil.membreDepuis.getMonth()]} ${profil.membreDepuis.getFullYear()}`
        : null;

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
        >
            <EnTete titre="Profil" onBack={nav.retour} />

            {!profil && !erreur && <ActivityIndicator color={JOUR.terracotta} style={{ marginTop: 40 }} />}
            {erreur && (
                <View style={styles.erreur}>
                    <Feather name="alert-circle" size={16} color={JOUR.rouge} />
                    <Text style={styles.erreurTexte}>{erreur}</Text>
                </View>
            )}

            {profil && (
                <>
                    {/* Identité */}
                    <View style={styles.identite}>
                        <Avatar nom={profil.nom ?? nom} photo={profil.photo} taille={84} />
                        <Text style={styles.nom}>{profil.nom ?? nom}</Text>
                        <Text style={styles.role}>{ROLE_LABELS[profil.role] ?? ''}</Text>
                        <View style={styles.infoLigne}>
                            {profil.quartier && (
                                <>
                                    <Feather name="map-pin" size={13} color={colors.texteDiscret} />
                                    <Text style={styles.discret}>{profil.quartier}</Text>
                                </>
                            )}
                            {depuis && <Text style={styles.discret}>{profil.quartier ? ' · ' : ''}Membre depuis {depuis}</Text>}
                        </View>
                        {peutEtreFavori && (
                            <TouchableOpacity style={styles.favori} onPress={basculerFavori} activeOpacity={0.85}>
                                <Coeur plein={profil.favori} couleur={colors.texte} taille={18} />
                                <Text style={styles.favoriTexte}>{profil.favori ? 'Dans mes favoris' : 'Ajouter aux favoris'}</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Statistiques */}
                    <View style={styles.stats}>
                        <View style={styles.stat}>
                            <Text style={styles.statValeur}>{profil.note != null && profil.nbAvis > 0 ? note(profil.note) : '—'}</Text>
                            <Text style={styles.statLabel}>Note</Text>
                        </View>
                        <View style={styles.stat}>
                            <Text style={styles.statValeur}>{profil.nbAvis}</Text>
                            <Text style={styles.statLabel}>Avis</Text>
                        </View>
                        <View style={styles.stat}>
                            <Text style={styles.statValeur}>
                                {profil.role === 'client' ? profil.missionsPubliees : profil.missionsRealisees}
                            </Text>
                            <Text style={styles.statLabel}>{profil.role === 'client' ? 'Missions publiées' : 'Missions réalisées'}</Text>
                        </View>
                    </View>

                    {/* Avis reçus */}
                    <Text style={styles.section}>Avis reçus</Text>
                    {profil.avis.length === 0 && <Text style={styles.discret}>Pas encore d’avis.</Text>}
                    {profil.avis.map((a) => (
                        <View key={a.id} style={styles.avis}>
                            <View style={styles.avisHaut}>
                                <Text style={styles.avisAuteur}>{a.auteur}</Text>
                                <Text style={styles.discret}>{ilYA(a.date)}</Text>
                            </View>
                            <View style={styles.etoiles}>
                                {[1, 2, 3, 4, 5].map((i) => (
                                    <Etoile key={i} pleine={i <= a.note} couleurVide={colors.bordure} taille={14} />
                                ))}
                            </View>
                            {a.commentaire ? <Text style={styles.commentaire}>{a.commentaire}</Text> : null}
                            <Text style={styles.discret} numberOfLines={1}>Mission : {a.mission}</Text>
                        </View>
                    ))}
                </>
            )}
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.fond },
        identite: { alignItems: 'center', gap: 4 },
        nom: { ...TYPO.h1, color: colors.texte, marginTop: 10 },
        role: { ...TYPO.texte, color: colors.texteSecondaire },
        infoLigne: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
        discret: { ...TYPO.petit, color: colors.texteDiscret },
        favori: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginTop: 12,
            paddingVertical: 8,
            paddingHorizontal: 14,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: colors.bordure,
            backgroundColor: colors.surface,
        },
        favoriTexte: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texte },
        stats: { flexDirection: 'row', gap: 8, marginTop: 20 },
        stat: {
            flex: 1,
            alignItems: 'center',
            paddingVertical: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.bordure,
            backgroundColor: colors.surface,
        },
        statValeur: { fontFamily: FONTS.bold, fontSize: 20, color: colors.texte },
        statLabel: { ...TYPO.petit, color: colors.texteSecondaire, textAlign: 'center', marginTop: 2 },
        section: { ...TYPO.h2, color: colors.texte, marginTop: 24, marginBottom: 10 },
        avis: {
            gap: 6,
            padding: 12,
            marginBottom: 10,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.bordure,
            backgroundColor: colors.surface,
        },
        avisHaut: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
        avisAuteur: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texte },
        etoiles: { flexDirection: 'row', gap: 2 },
        commentaire: { ...TYPO.texte, lineHeight: 20, color: colors.texteSecondaire },
        erreur: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            padding: 12,
            borderRadius: 10,
            backgroundColor: 'rgba(217, 83, 79, 0.1)',
        },
        erreurTexte: { ...TYPO.petit, color: JOUR.rouge, flex: 1 },
    });
