import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text } from 'react-native';
import Logo from './logo';
import { JOUR, TYPO, useTheme } from '../theme';

// Le pilote natif n'existe pas sur le web
const NATIF = Platform.OS !== 'web';

// Écran de chargement au lancement : logo qui apparaît, barre qui glisse,
// puis fondu vers l'app quand tout est prêt (termine = true).
export default function EcranChargement({ termine = false, onFini }) {
    const { colors } = useTheme();
    // Valeurs animées créées une seule fois
    const [apparition] = useState(() => new Animated.Value(0)); // logo : 0 → 1
    const [barre] = useState(() => new Animated.Value(0));      // segment de la barre : va-et-vient
    const [sortie] = useState(() => new Animated.Value(1));     // opacité de tout l'écran

    // Entrée du logo puis barre en boucle
    useEffect(() => {
        Animated.timing(apparition, {
            toValue: 1,
            duration: 600,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: NATIF,
        }).start();
        const boucle = Animated.loop(
            Animated.timing(barre, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIF })
        );
        boucle.start();
        return () => boucle.stop();
    }, [apparition, barre]);

    // Tout est prêt : fondu puis on prévient le parent
    useEffect(() => {
        if (!termine) return;
        Animated.timing(sortie, { toValue: 0, duration: 350, useNativeDriver: NATIF }).start(() => onFini?.());
    }, [termine, sortie, onFini]);

    const monter = apparition.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });
    const glisser = barre.interpolate({ inputRange: [0, 1], outputRange: [-48, 120] });

    return (
        <Animated.View
            style={[styles.ecran, { backgroundColor: colors.fond, opacity: sortie }]}
            pointerEvents={termine ? 'none' : 'auto'}
        >
            <Animated.View style={{ opacity: apparition, transform: [{ translateY: monter }] }}>
                <Logo taille={52} slogan />
            </Animated.View>

            {/* Barre de progression : un segment orange glisse sur un rail discret */}
            <Animated.View style={[styles.rail, { backgroundColor: colors.bordure, opacity: apparition }]}>
                <Animated.View style={[styles.segment, { transform: [{ translateX: glisser }] }]} />
            </Animated.View>

            <Text style={[styles.bas, { color: colors.texteDiscret }]}>Bruxelles · entre voisins</Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    // Par-dessus toute la page (absoluteFillObject n'existe plus dans React Native 0.88)
    ecran: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
    },
    rail: { width: 120, height: 4, borderRadius: 2, marginTop: 32, overflow: 'hidden' },
    segment: { width: 48, height: 4, borderRadius: 2, backgroundColor: JOUR.terracotta },
    bas: { ...TYPO.petit, position: 'absolute', bottom: 48 },
});
