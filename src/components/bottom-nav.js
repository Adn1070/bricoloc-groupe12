import { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BLANC, FONTS, JOUR, useTheme } from '../theme';

// Onglets de la barre du bas, différents selon le mode.
// Client : il publie et suit SES missions (publier = bouton flottant « + »).
// Bricoleur : il cherche des missions autour de lui et suit SES travaux (candidatures, missions acceptées).
const ONGLETS = {
    client: [
        { key: 'missions', label: 'Accueil', icon: 'home' },
        { key: 'mes-missions', label: 'Mes missions', icon: 'clipboard' },
        { key: 'messages', label: 'Chat', icon: 'message-circle' },
        { key: 'profil', label: 'Profil', icon: 'user' },
    ],
    bricoleur: [
        { key: 'missions', label: 'Trouver', icon: 'search' },
        { key: 'mes-missions', label: 'Mes travaux', icon: 'tool' },
        { key: 'messages', label: 'Chat', icon: 'message-circle' },
        { key: 'profil', label: 'Profil', icon: 'user' },
    ],
};

export default function BottomNav({ active, onChange, nonLus = 0, mode = 'client' }) {
    const TABS = ONGLETS[mode] ?? ONGLETS.client;
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();

    const changerOnglet = (cle) => {
        // Vibration de sélection au changement d'onglet
        Haptics.selectionAsync();
        onChange(cle);
    };

    return (
        <View style={[styles.barre, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            {TABS.map((tab) => {
                const actif = active === tab.key;
                // Actif en orange (libellé en Inter SemiBold), inactifs en gris
                const couleur = actif ? JOUR.terracotta : colors.navInactif;
                return (
                    <TouchableOpacity key={tab.key} style={styles.item} onPress={() => changerOnglet(tab.key)}>
                        <View>
                            <Feather name={tab.icon} size={22} color={couleur} />
                            {/* Badge des messages non lus sur l'onglet Chat */}
                            {tab.key === 'messages' && nonLus > 0 && (
                                <View style={styles.badge}>
                                    <Text style={styles.badgeTexte}>{nonLus > 9 ? '9+' : nonLus}</Text>
                                </View>
                            )}
                        </View>
                        <Text style={[styles.label, { color: couleur, fontFamily: actif ? FONTS.semi : FONTS.medium }]}>
                            {tab.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    barre: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderTopLeftRadius: 26,
        borderTopRightRadius: 26,
        paddingTop: 12,
        shadowColor: colors.ombre,
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -3 },
        elevation: 8,
    },
    item: { flex: 1, alignItems: 'center', gap: 4 },
    label: { fontSize: 11 },
    badge: {
        position: 'absolute',
        top: -5,
        right: -10,
        minWidth: 18,
        height: 18,
        borderRadius: 9,
        paddingHorizontal: 4,
        borderWidth: 2,
        borderColor: colors.surface,
        backgroundColor: colors.terracotta,
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeTexte: { fontFamily: FONTS.bold, fontSize: 9, color: BLANC },
});