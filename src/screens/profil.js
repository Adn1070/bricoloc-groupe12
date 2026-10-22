import { useMemo } from 'react';
import { View, Text, Switch, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Badge from '../components/badge';
import Bouton from '../components/bouton';
import { BLANC, FONTS, JOUR, TYPO, initiales, useTheme } from '../theme';
import { ROLE_LABELS, useUtilisateur } from '../utilisateur';

// Les deux modes proposés aux comptes "client et bricoleur"
const MODES = [
    { key: 'client', label: 'Mode client' },
    { key: 'bricoleur', label: 'Mode bricoleur' },
];

export default function ProfilScreen({ notificationsOn, onChangeNotifications }) {
    const { colors, isDark, basculer } = useTheme();
    // Utilisateur connecté, mode actif et déconnexion
    const { utilisateur, roleActif, changerRole, deconnecter } = useUtilisateur();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();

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

    // Passage mode client <-> mode bricoleur : petit choc léger
    const choisirMode = (cle) => {
        if (cle === roleActif) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        changerRole(cle);
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top + 24 }]}>
            <View style={styles.avatar}>
                <Text style={styles.avatarTexte}>{initiales(utilisateur.nom)}</Text>
            </View>
            <Text style={styles.nom}>{utilisateur.nom}</Text>
            {/* Rôle du compte */}
            <Badge
                texte={ROLE_LABELS[utilisateur.role]}
                fond={colors.terracottaPale}
                couleur={colors.terracottaTexte}
                style={styles.badgeRole}
            />

            {/* Sélecteur de mode, seulement pour les comptes "client et bricoleur" */}
            {utilisateur.role === 'les_deux' && (
                <View style={styles.segments}>
                    {MODES.map((m) => {
                        const actif = roleActif === m.key;
                        return (
                            <TouchableOpacity
                                key={m.key}
                                style={[styles.segment, actif && styles.segmentActif]}
                                onPress={() => choisirMode(m.key)}
                                activeOpacity={0.85}
                            >
                                <Text style={[styles.segmentTexte, { color: actif ? BLANC : colors.texteSecondaire }]}>
                                    {m.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            )}

            <View style={styles.carte}>
                <View style={styles.ligne}>
                    <Feather name="map-pin" size={18} color={colors.terracotta} />
                    <Text style={styles.ligneLabel}>Quartier</Text>
                    <Text style={styles.ligneValeur}>Bruxelles</Text>
                </View>
                <View style={styles.ligne}>
                    <Feather name="star" size={18} color={colors.terracotta} />
                    <Text style={styles.ligneLabel}>Note</Text>
                    <Text style={styles.ligneValeur}>4,8</Text>
                </View>
                <View style={styles.ligne}>
                    <Feather name="check-circle" size={18} color={colors.terracotta} />
                    <Text style={styles.ligneLabel}>Missions réalisées</Text>
                    <Text style={styles.ligneValeur}>12</Text>
                </View>
                {/* Activer / couper les notifications de l'app */}
                <View style={styles.ligne}>
                    <Feather name="bell" size={18} color={colors.terracotta} />
                    <Text style={styles.ligneLabel}>Notifications</Text>
                    <Switch
                        value={notificationsOn}
                        onValueChange={changerNotifications}
                        trackColor={{ false: colors.bordure, true: colors.terracotta }}
                        thumbColor={BLANC}
                        ios_backgroundColor={colors.bordure}
                    />
                </View>
                <View style={[styles.ligne, { marginBottom: 0 }]}>
                    <Feather name={isDark ? 'moon' : 'sun'} size={18} color={colors.terracotta} />
                    <Text style={styles.ligneLabel}>Mode nuit</Text>
                    <Switch
                        value={isDark}
                        onValueChange={changerTheme}
                        trackColor={{ false: colors.bordure, true: colors.terracotta }}
                        thumbColor={BLANC}
                        ios_backgroundColor={colors.bordure}
                    />
                </View>
            </View>

            {/* Déconnexion : bouton secondaire du design system */}
            <Bouton titre="Se déconnecter" icone="log-out" variante="secondaire" onPress={deconnecter} style={styles.deconnexion} />
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond, alignItems: 'center', paddingHorizontal: 16 },
    avatar: {
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: colors.terracotta,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarTexte: { fontFamily: FONTS.extra, fontSize: 34, color: BLANC },
    // Typo du design system
    nom: { ...TYPO.h1, color: colors.texte, marginTop: 16 },
    badgeRole: { alignSelf: 'center', marginTop: 8 },
    // Sélecteur à deux segments, le segment actif en orange
    segments: {
        alignSelf: 'stretch',
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 10,
        padding: 4,
        marginTop: 16,
    },
    segment: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 8 },
    segmentActif: { backgroundColor: JOUR.terracotta },
    segmentTexte: { ...TYPO.texte, fontFamily: FONTS.semi },
    carte: {
        alignSelf: 'stretch',
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.bordure,
        padding: 16,
        marginTop: 24,
    },
    ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
    ligneLabel: { flex: 1, ...TYPO.texte, color: colors.texteSecondaire },
    ligneValeur: { fontFamily: FONTS.bold, fontSize: 14, color: colors.texte },
    deconnexion: { marginTop: 24 },
});