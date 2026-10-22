import Svg, { Path } from 'react-native-svg';
import { JOUR } from '../theme';

// Cœur Feather dessiné en SVG pour pouvoir le remplir quand la mission est en favori
export default function Coeur({ plein, couleur, taille = 20 }) {
    return (
        <Svg width={taille} height={taille} viewBox="0 0 24 24">
            <Path
                d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
                stroke={plein ? JOUR.rouge : couleur}
                fill={plein ? JOUR.rouge : 'none'}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}
