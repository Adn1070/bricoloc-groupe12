const RAYON_TERRE_KM = 6371;

const enRadians = (degres) => (degres * Math.PI) / 180;

// Formule de Haversine : la Terre est une sphère, donc on ne peut pas mesurer
// la distance en ligne droite sur une carte plate. On calcule l'angle entre les
// deux points vus depuis le centre de la Terre, puis on le multiplie par le
// rayon de la Terre pour obtenir la distance en km le long de sa surface.
export function distanceKm(lat1, lon1, lat2, lon2) {
    const dLat = enRadians(lat2 - lat1);
    const dLon = enRadians(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(enRadians(lat1)) * Math.cos(enRadians(lat2)) * Math.sin(dLon / 2) ** 2;
    const angle = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return RAYON_TERRE_KM * angle;
}

// 0.85 -> "850 m" ; 1.23 -> "1,2 km"
export function formaterDistance(km) {
    if (km < 1) {
        return `${Math.round(km * 1000)} m`;
    }
    return `${km.toFixed(1).replace('.', ',')} km`;
}
