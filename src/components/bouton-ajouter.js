import { TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { BLANC, JOUR, useTheme } from '../theme';

// Bouton flottant "+" de l'accueil (en bas à droite, au-dessus de la barre) : ouvre Publier
export default function BoutonAjouter({ onPress }) {
    const { colors } = useTheme();

    const appuyer = () => {
        // Petit choc à l'ouverture de l'écran Publier
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
    };

    return (
        <TouchableOpacity
            style={[styles.bouton, { shadowColor: colors.ombre }]}
            onPress={appuyer}
            activeOpacity={0.85}
            accessibilityLabel="Publier une mission"
        >
            <Feather name="plus" size={26} color={BLANC} />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    bouton: {
        position: 'absolute',
        right: 16,
        bottom: 16,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: JOUR.terracotta,
        alignItems: 'center',
        justifyContent: 'center',
        shadowOpacity: 0.2,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 3 },
        elevation: 5,
    },
});
