import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { ecouterBannieres } from '../utils/banniere';

// Durée d'affichage d'une bannière
const DUREE = 5000;

// Bannière en haut de l'écran pour les nouveautés (candidature, message, acceptation…).
// Toucher la bannière ouvre l'écran concerné (onOuvrir(data)) ; elle disparaît seule après 5 s.
export default function BanniereApp({ onOuvrir }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const [banniere, setBanniere] = useState(null);
    // Position verticale animée (créée une seule fois)
    const [position] = useState(() => new Animated.Value(-160));
    const minuteur = useRef(null);

    useEffect(() => {
        const cacher = () =>
            Animated.timing(position, { toValue: -160, duration: 250, useNativeDriver: true }).start(() =>
                setBanniere(null)
            );
        const desabonner = ecouterBannieres((nouvelle) => {
            setBanniere(nouvelle);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Animated.spring(position, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
            clearTimeout(minuteur.current);
            minuteur.current = setTimeout(cacher, DUREE);
        });
        return () => {
            desabonner();
            clearTimeout(minuteur.current);
        };
    }, [position]);

    if (!banniere) return null;

    const toucher = () => {
        clearTimeout(minuteur.current);
        Animated.timing(position, { toValue: -160, duration: 200, useNativeDriver: true }).start(() => setBanniere(null));
        onOuvrir?.(banniere.data ?? {});
    };

    return (
        <Animated.View
            style={[styles.conteneur, { top: insets.top + 8, transform: [{ translateY: position }] }]}
            pointerEvents="box-none"
        >
            <TouchableOpacity style={styles.banniere} onPress={toucher} activeOpacity={0.9}>
                <View style={styles.icone}>
                    <Feather name="bell" size={18} color={BLANC} />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.titre} numberOfLines={1}>{banniere.titre}</Text>
                    <Text style={styles.texte} numberOfLines={2}>{banniere.texte}</Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.texteDiscret} />
            </TouchableOpacity>
        </Animated.View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        conteneur: { position: 'absolute', left: 12, right: 12, zIndex: 100 },
        banniere: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.bordure,
            borderLeftWidth: 4,
            borderLeftColor: JOUR.terracotta,
            padding: 12,
            shadowColor: colors.ombre,
            shadowOpacity: 0.15,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 4 },
            elevation: 10,
        },
        icone: { width: 36, height: 36, borderRadius: 18, backgroundColor: JOUR.terracotta, alignItems: 'center', justifyContent: 'center' },
        titre: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texte },
        texte: { ...TYPO.petit, color: colors.texteSecondaire, marginTop: 1 },
    });
