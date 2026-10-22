import { useMemo } from 'react';
import { View, Text, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BLANC, FONTS, useTheme } from '../theme';

export default function ProfilScreen({ onLogout, notificationsOn, onChangeNotifications }) {
    const { colors, isDark, basculer } = useTheme();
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

    return (
        <View style={[styles.container, { paddingTop: insets.top + 24 }]}>
            <View style={styles.avatar}>
                <Text style={styles.avatarTexte}>A</Text>
            </View>
            <Text style={styles.nom}>Adnane El Filali</Text>
            <Text style={styles.role}>Client et bricoleur</Text>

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

            <TouchableOpacity style={styles.deconnexion} onPress={onLogout}>
                <Feather name="log-out" size={16} color={colors.rouge} />
                <Text style={styles.deconnexionTexte}>Se déconnecter</Text>
            </TouchableOpacity>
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
    nom: { fontFamily: FONTS.extra, fontSize: 22, letterSpacing: -0.5, color: colors.texte, marginTop: 16 },
    role: { fontFamily: FONTS.regular, fontSize: 13, color: colors.texteDiscret, marginTop: 4 },
    carte: {
        alignSelf: 'stretch',
        backgroundColor: colors.surface,
        borderRadius: 22,
        padding: 16,
        marginTop: 24,
    },
    ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
    ligneLabel: { flex: 1, fontFamily: FONTS.medium, fontSize: 14, color: colors.texteSecondaire },
    ligneValeur: { fontFamily: FONTS.bold, fontSize: 14, color: colors.texte },
    deconnexion: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 24,
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 999,
        backgroundColor: colors.surface,
    },
    deconnexionTexte: { fontFamily: FONTS.bold, fontSize: 14, color: colors.rouge },
});