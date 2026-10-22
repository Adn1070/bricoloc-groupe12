import { normaliser } from '../utils/texte';

// Coordonnées approximatives (centre) des quartiers de Bruxelles
export const QUARTIERS = {
    Ixelles: { latitude: 50.8333, longitude: 4.3667 },
    Schaerbeek: { latitude: 50.867, longitude: 4.373 },
    Etterbeek: { latitude: 50.8352, longitude: 4.389 },
    Bruxelles: { latitude: 50.8467, longitude: 4.3525 },
    'Saint-Gilles': { latitude: 50.8274, longitude: 4.3453 },
    Anderlecht: { latitude: 50.8366, longitude: 4.3086 },
    Uccle: { latitude: 50.8003, longitude: 4.3365 },
    Forest: { latitude: 50.81, longitude: 4.325 },
    Molenbeek: { latitude: 50.8553, longitude: 4.314 },
    Jette: { latitude: 50.878, longitude: 4.326 },
    Laeken: { latitude: 50.88, longitude: 4.35 },
    'Woluwe-Saint-Lambert': { latitude: 50.849, longitude: 4.429 },
};

// Cherche un quartier sans tenir compte des majuscules ni des accents
// ("ixelles", "IXELLES" -> Ixelles). Renvoie null si le quartier est inconnu.
export function trouverQuartier(nom = '') {
    const recherche = normaliser(nom.trim());
    const cle = Object.keys(QUARTIERS).find((q) => normaliser(q) === recherche);
    return cle ? QUARTIERS[cle] : null;
}
