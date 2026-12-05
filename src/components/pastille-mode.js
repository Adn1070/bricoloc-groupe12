import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useUtilisateur } from '../utilisateur';

// Petite pastille qui montre le mode actuel (client ou bricoleur).
// Pour un compte « les deux », la toucher bascule de mode directement.
export default function PastilleMode({ style }) {
    const { colors } = useTheme();
    const { utilisateur, roleActif, changerRole } = useUtilisateur();
    const peutChanger = utilisateur?.role === 'les_deux';
    const modeBricoleur = roleActif === 'bricoleur';

    const basculer = () => {
        Haptics.selectionAsync();
        changerRole(modeBricoleur ? 'client' : 'bricoleur');
    };

    return (
        <TouchableOpacity
            onPress={basculer}
            disabled={!peutChanger}
            activeOpacity={0.8}
            style={[
                styles.pastille,
                { backgroundColor: modeBricoleur ? colors.surface : colors.terracottaPale, borderColor: colors.bordure },
                style,
            ]}
            accessibilityLabel={peutChanger ? 'Changer de mode' : undefined}
        >
            <Feather name={modeBricoleur ? 'tool' : 'user'} size={13} color={JOUR.terracotta} />
            <Text style={[styles.texte, { color: colors.texte }]}>{modeBricoleur ? 'Mode bricoleur' : 'Mode client'}</Text>
            {peutChanger && <Feather name="repeat" size={12} color={colors.texteDiscret} />}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    pastille: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 6,
        paddingVertical: 5,
        paddingHorizontal: 10,
        borderRadius: 14,
        borderWidth: 1,
    },
    texte: { ...TYPO.petit, fontFamily: FONTS.semi },
});
