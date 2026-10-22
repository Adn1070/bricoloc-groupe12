import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { BLANC, FONTS, useTheme } from '../theme';

export default function Logo({ clair = false, taille = 30 }) {
    const { colors } = useTheme();
    const maison = clair ? BLANC : colors.terracotta;
    const marteau = clair ? BLANC : colors.texte;

    return (
        <View style={styles.row}>
            <Svg width={taille} height={taille} viewBox="0 0 24 24" fill="none">
                <Path
                    d="M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10"
                    stroke={maison}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <Path d="M9.5 17 14 12.5" stroke={marteau} strokeWidth={2} strokeLinecap="round" />
                <Path d="M12 10.5 15.5 14" stroke={marteau} strokeWidth={3.2} strokeLinecap="round" />
            </Svg>
            <Text style={[styles.texte, { color: clair ? BLANC : colors.texte }]}>
                Brico Loc
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    texte: { fontFamily: FONTS.extra, fontSize: 21, letterSpacing: -0.5 },
});