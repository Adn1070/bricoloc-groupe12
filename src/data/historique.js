import { joursAvant } from '../utils/dates';

// SIMULATION : missions déjà réalisées par l'utilisateur comme bricoleur avant la démo,
// avec le montant net reçu et l'avis du client (remplacé par l'historique de l'API).
// Sert de valeur de départ réaliste pour la note, les gains et les listes du profil.
export const HISTORIQUE = [
    {
        id: 'h1',
        titre: 'Monter une étagère Kallax',
        date: joursAvant(12),
        net: 25.5,
        avis: { auteur: 'Claire V.', note: 5, commentaire: 'Rapide et très soigneux, je recommande.' },
    },
    {
        id: 'h2',
        titre: 'Changer un joint de robinet',
        date: joursAvant(20),
        net: 17,
        avis: { auteur: 'Youssef K.', note: 5, commentaire: 'Problème réglé en 20 minutes, merci !' },
    },
    {
        id: 'h3',
        titre: 'Poser une tringle à rideaux',
        date: joursAvant(27),
        net: 21.25,
        avis: { auteur: 'Marie L.', note: 4, commentaire: 'Bon travail, un peu de retard au rendez-vous.' },
    },
    {
        id: 'h4',
        titre: 'Monter un bureau',
        date: joursAvant(35),
        net: 34,
        avis: { auteur: 'Lucas P.', note: 5, commentaire: 'Très sympa et efficace.' },
    },
    {
        id: 'h5',
        titre: 'Accrocher des cadres',
        date: joursAvant(41),
        net: 12.75,
        avis: { auteur: 'Inès B.', note: 5, commentaire: 'Tout est parfaitement aligné, top !' },
    },
];
