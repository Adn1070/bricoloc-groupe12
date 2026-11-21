import { View, Text, Image } from 'react-native';
import { FONTS, initiales, useTheme } from '../theme';

// Avatar rond : la photo si elle existe, sinon les initiales du nom ("Thomas D." -> "TD")
export default function Avatar({ nom, photo, taille = 44, style }) {
    const { colors } = useTheme();
    const rond = { width: taille, height: taille, borderRadius: taille / 2 };

    if (photo) {
        return <Image source={{ uri: photo }} style={[rond, { backgroundColor: colors.placeholder }, style]} />;
    }

    return (
        <View
            style={[
                rond,
                { backgroundColor: colors.terracottaPale, alignItems: 'center', justifyContent: 'center' },
                style,
            ]}
        >
            <Text style={{ fontFamily: FONTS.bold, fontSize: taille * 0.36, color: colors.terracottaTexte }}>
                {initiales(nom)}
            </Text>
        </View>
    );
}
