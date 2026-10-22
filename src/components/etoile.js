import Svg, { Path } from 'react-native-svg';
import { JOUR } from '../theme';

// Étoile Feather dessinée en SVG pour pouvoir la remplir en orange
export default function Etoile({ pleine, couleurVide, taille = 40 }) {
    return (
        <Svg width={taille} height={taille} viewBox="0 0 24 24">
            <Path
                d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                stroke={pleine ? JOUR.terracotta : couleurVide}
                fill={pleine ? JOUR.terracotta : 'none'}
                strokeWidth={1.6}
                strokeLinejoin="round"
            />
        </Svg>
    );
}
