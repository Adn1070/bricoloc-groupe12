import { View, Text, StyleSheet } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { BLANC, JOUR, TYPO, useTheme } from '../theme';

// Logo BricoLoc : maison au contour orange avec une clé à molette en diagonale,
// texte "Brico" (ardoise) + "Loc" (orange). clair = tout en blanc (sur fond orange).
export default function Logo({ clair = false, taille = 30, slogan = false }) {
    const { colors, isDark } = useTheme();
    const maison = clair ? BLANC : JOUR.terracotta;
    const cle = clair ? BLANC : isDark ? colors.texte : JOUR.texte;
    const couleurBrico = clair ? BLANC : colors.texte;
    const couleurLoc = clair ? BLANC : JOUR.terracotta;

    return (
        <View style={styles.bloc}>
            <View style={styles.row}>
                <Svg width={taille} height={taille} viewBox="0 0 24 24" fill="none">
                    {/* Maison : toit pointu + murs, trait épais */}
                    <Path
                        d="M2.5 11.5 12 3l9.5 8.5M5 9.5V21h14V9.5"
                        stroke={maison}
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    {/* Clé à molette en diagonale, réduite pour tenir dans la maison */}
                    <G transform="translate(6.6 9.4) scale(0.45)">
                        <Path
                            d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"
                            stroke={cle}
                            strokeWidth={4}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </G>
                </Svg>
                <Text style={styles.texte}>
                    <Text style={{ color: couleurBrico }}>Brico</Text>
                    <Text style={{ color: couleurLoc }}>Loc</Text>
                </Text>
            </View>
            {/* Slogan optionnel sous le logo */}
            {slogan && (
                <Text style={[styles.slogan, { color: clair ? BLANC : colors.texteSecondaire }]}>
                    Des voisins pour tous vos petits travaux
                </Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    bloc: { alignItems: 'center' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    texte: { fontFamily: 'Poppins_700Bold', fontSize: 21, letterSpacing: -0.3 },
    slogan: { ...TYPO.petit, marginTop: 4 },
});
