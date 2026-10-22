import { View, Text } from 'react-native';
import { FONTS, initiales, useTheme } from '../theme';

// Avatar rond avec les initiales d'un nom ("Thomas D." -> "TD")
export default function Avatar({ nom, taille = 44, style }) {
    const { colors } = useTheme();
    return (
        <View
            style={[
                {
                    width: taille,
                    height: taille,
                    borderRadius: taille / 2,
                    backgroundColor: colors.terracottaPale,
                    alignItems: 'center',
                    justifyContent: 'center',
                },
                style,
            ]}
        >
            <Text style={{ fontFamily: FONTS.bold, fontSize: taille * 0.36, color: colors.terracottaTexte }}>
                {initiales(nom)}
            </Text>
        </View>
    );
}
