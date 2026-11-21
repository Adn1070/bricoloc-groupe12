import { joursAvant } from '../utils/dates';

// SIMULATION : missions déjà réalisées par l'utilisateur comme bricoleur avant la démo,
// avec le montant net reçu et l'avis du client (remplacé par l'historique de l'API).
// Sert de valeur de départ réaliste pour la note, les gains et les listes du profil.
export const HISTORIQUE = [
    {
        id: 'h1',
        titre: 'Monter une étagère Kallax',
        date: joursAvant(3),
        net: 25.5,
        avis: { auteur: 'Claire V.', note: 5, commentaire: 'Rapide et très soigneux, je recommande sans hésiter.' },
    },
    {
        id: 'h2',
        titre: 'Changer un joint de robinet',
        date: joursAvant(9),
        net: 17,
        avis: { auteur: 'Youssef K.', note: 4, commentaire: 'Fuite réparée en 20 minutes. Il a juste oublié de ranger un outil.' },
    },
    {
        id: 'h3',
        titre: 'Poser une tringle à rideaux',
        date: joursAvant(16),
        net: 21.25,
        avis: { auteur: 'Marie L.', note: 3, commentaire: "Le travail est correct, mais 40 minutes de retard sans prévenir." },
    },
    {
        id: 'h4',
        titre: 'Monter un bureau',
        date: joursAvant(24),
        net: 34,
        avis: { auteur: 'Lucas P.', note: 5, commentaire: 'Très sympa et efficace, le bureau est parfaitement stable.' },
    },
    {
        id: 'h5',
        titre: 'Accrocher des cadres',
        date: joursAvant(33),
        net: 12.75,
        avis: { auteur: 'Inès B.', note: 4, commentaire: 'Tout est bien aligné. Un peu cher pour 4 cadres, mais propre.' },
    },
    {
        id: 'h6',
        titre: 'Installer un luminaire',
        date: joursAvant(47),
        net: 29.75,
        avis: { auteur: 'Pierre D.', note: 5, commentaire: 'Explications claires et travail aux normes, parfait.' },
    },
];
