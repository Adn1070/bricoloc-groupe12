import { useMemo } from 'react';
import { View, Text, Switch, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../components/avatar';
import Badge from '../components/badge';
import Bouton from '../components/bouton';
import Etoile from '../components/etoile';
import Segments from '../components/segments';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { ROLE_LABELS, useUtilisateur } from '../utilisateur';
import { useMissions } from '../missions';
import { formaterNote, statistiques } from '../utils/activite';
import { formaterPrix } from '../utils/prix';

// Les deux modes proposés aux comptes "client et bricoleur"
const MODES = [
    { key: 'client', label: 'Mode client' },
    { key: 'bricoleur', label: 'Mode bricoleur' },
];

// Quartier affiché si l'utilisateur n'en a pas (comme sur l'accueil)
const QUARTIER_PAR_DEFAUT = 'Ixelles';

export default function ProfilScreen({ notificationsOn, onChangeNotifications, nav }) {
    const { colors, isDark, basculer } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    // Utilisateur connecté, mode actif et déconnexion
    const { utilisateur, roleActif, changerRole, deconnecter } = useUtilisateur();
    const { missions } = useMissions();
    // Note, avis, missions et gains calculés à partir des missions (voir utils/activite.js)
    const stats = statistiques(missions);

    const changerTheme = () => {
        // Petit choc au passage jour / nuit
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        basculer();
    };

    const changerNotifications = (actif) => {
        // Petit choc au changement
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onChangeNotifications(actif);
    };

    // Une ligne de carte : icône, libellé, puis une valeur ou un chevron (ou un élément à droite)
    const ligne = ({ icone, label, valeur, droite, onPress, derniere = false }) => {
        const Conteneur = onPress ? TouchableOpacity : View;
        return (
            <Conteneur style={[styles.ligne, !derniere && styles.ligneBordure]} onPress={onPress} activeOpacity={0.85}>
                <Feather name={icone} size={18} color={JOUR.terracotta} />
                <Text style={styles.ligneLabel}>{label}</Text>
                {valeur && <Text style={styles.ligneValeur}>{valeur}</Text>}
                {droite}
                {onPress && <Feather name="chevron-right" size={18} color={colors.texteDiscret} />}
            </Conteneur>
        );
    };

    // Statistiques en 3 cartes
    const statsCartes = [
        { label: 'Missions réalisées', valeur: String(stats.realisees) },
        { label: 'Missions publiées', valeur: String(stats.publiees) },
        { label: 'Gains', valeur: formaterPrix(stats.gains) },
    ];

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 24, paddingHorizontal: 16, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
        >
            {/* En-tête : avatar, nom, rôle et note moyenne */}
            <View style={styles.haut}>
                <Avatar nom={utilisateur.nom} taille={88} />
                <Text style={styles.nom}>{utilisateur.nom}</Text>
                <Badge
                    texte={ROLE_LABELS[utilisateur.role]}
                    fond={colors.terracottaPale}
                    couleur={colors.terracottaTexte}
                    style={styles.badgeRole}
                />
                <View style={styles.note}>
                    {[1, 2, 3, 4, 5].map((v) => (
                        <Etoile key={v} pleine={v <= Math.round(stats.note)} couleurVide={colors.texteDiscret} taille={16} />
                    ))}
                    <Text style={styles.noteTexte}>
                        {formaterNote(stats.note)} · {stats.nbAvis} avis
                    </Text>
                </View>
            </View>

            {/* Rangée de 3 statistiques */}
            <View style={styles.stats}>
                {statsCartes.map((s) => (
                    <View key={s.label} style={styles.stat}>
                        <Text style={styles.statValeur} numberOfLines={1} adjustsFontSizeToFit>
                            {s.valeur}
                        </Text>
                        <Text style={styles.statLabel} numberOfLines={2}>
                            {s.label}
                        </Text>
                    </View>
                ))}
            </View>

            {/* Sélecteur de mode, seulement pour les comptes "client et bricoleur" */}
            {utilisateur.role === 'les_deux' && (
                <Segments options={MODES} valeur={roleActif} onChange={changerRole} variante="orange" style={styles.segments} />
            )}

            {/* Mon activité */}
            <Text style={styles.sectionTitre}>Mon activité</Text>
            <View style={styles.carte}>
                {ligne({ icone: 'star', label: 'Mes évaluations', onPress: () => nav.ouvrir('evaluations') })}
                {ligne({
                    icone: 'credit-card',
                    label: 'Mes paiements',
                    onPress: () => nav.ouvrir('paiements'),
                    derniere: true,
                })}
            </View>

            {/* Paramètres */}
            <Text style={styles.sectionTitre}>Paramètres</Text>
            <View style={styles.carte}>
                {ligne({ icone: 'map-pin', label: 'Quartier', valeur: utilisateur.quartier ?? QUARTIER_PAR_DEFAUT })}
                {/* Activer / couper les notifications de l'app */}
                {ligne({
                    icone: 'bell',
                    label: 'Notifications',
                    droite: (
                        <Switch
                            value={notificationsOn}
                            onValueChange={changerNotifications}
                            trackColor={{ false: colors.bordure, true: JOUR.terracotta }}
                            thumbColor={BLANC}
                            ios_backgroundColor={colors.bordure}
                        />
                    ),
                })}
                {ligne({
                    icone: isDark ? 'moon' : 'sun',
                    label: 'Mode nuit',
                    derniere: true,
                    droite: (
                        <Switch
                            value={isDark}
                            onValueChange={changerTheme}
                            trackColor={{ false: colors.bordure, true: JOUR.terracotta }}
                            thumbColor={BLANC}
                            ios_backgroundColor={colors.bordure}
                        />
                    ),
                })}
            </View>

            {/* Déconnexion : bouton secondaire du design system */}
            <Bouton titre="Se déconnecter" icone="log-out" variante="secondaire" onPress={deconnecter} style={styles.deconnexion} />
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    // En-tête
    haut: { alignItems: 'center' },
    nom: { ...TYPO.h1, color: colors.texte, marginTop: 12, textAlign: 'center' },
    badgeRole: { alignSelf: 'center', marginTop: 8 },
    note: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 8 },
    noteTexte: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire, marginLeft: 6 },
    // Statistiques
    stats: { flexDirection: 'row', gap: 8, marginTop: 24 },
    stat: {
        flex: 1,
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 6,
    },
    statValeur: { fontFamily: FONTS.bold, fontSize: 18, color: colors.texte },
    statLabel: { ...TYPO.petit, color: colors.texteDiscret, textAlign: 'center', marginTop: 2 },
    segments: { marginTop: 16 },
    // Cartes
    sectionTitre: { ...TYPO.h2, color: colors.texte, marginTop: 24, marginBottom: 8 },
    carte: {
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.bordure,
        paddingHorizontal: 16,
    },
    ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
    ligneBordure: { borderBottomWidth: 1, borderBottomColor: colors.bordure },
    ligneLabel: { flex: 1, ...TYPO.texte, color: colors.texteSecondaire },
    ligneValeur: { ...TYPO.texte, fontFamily: FONTS.bold, color: colors.texte },
    deconnexion: { marginTop: 24 },
});
