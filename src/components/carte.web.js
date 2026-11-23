import { createElement } from 'react';
import { View } from 'react-native';

// Version web de la carte : react-native-maps n'existe pas dans un navigateur.
// On affiche une carte OpenStreetMap (iframe) centrée sur la zone, avec un repère.
export default function MapView({ style, initialRegion, region }) {
    const zone = region ?? initialRegion ?? { latitude: 50.8467, longitude: 4.3525, latitudeDelta: 0.02, longitudeDelta: 0.02 };
    const d = Math.max(zone.longitudeDelta ?? 0.02, 0.008);
    // Cadre de la carte : ouest, sud, est, nord
    const cadre = [zone.longitude - d, zone.latitude - d / 2, zone.longitude + d, zone.latitude + d / 2].join(',');
    const url = `https://www.openstreetmap.org/export/embed.html?bbox=${cadre}&layer=mapnik&marker=${zone.latitude},${zone.longitude}`;
    return (
        <View style={style}>
            {createElement('iframe', {
                src: url,
                title: 'Carte',
                style: { border: 0, width: '100%', height: '100%', pointerEvents: 'none' },
                loading: 'lazy',
            })}
        </View>
    );
}

// Le cercle de zone n'est pas dessiné sur le web (le repère suffit)
export function Circle() {
    return null;
}
