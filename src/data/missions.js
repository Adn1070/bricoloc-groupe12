import { BRICOLEURS } from './bricoleurs';
import { joursAvant } from '../utils/dates';

// Libellés de tous les statuts d'une mission (design system)
export const STATUT_LABELS = {
    publiee: 'Publiée',
    en_candidature: 'En candidature',
    acceptee: 'Acceptée',
    en_cours: 'En cours',
    terminee: 'Terminée',
    annulee: 'Annulée',
    refusee: 'Refusée',
};

// Statut affiché selon l'étape de la mission
// (publiee devient en_candidature dès qu'il y a des candidatures)
export function statutDeMission(mission) {
    switch (mission.etape) {
        case 'acceptee':
        case 'rdv_fixe':
            return 'acceptee';
        case 'en_cours':
        case 'attente_paiement':
            return 'en_cours';
        case 'terminee':
            return 'terminee';
        default:
            return mission.candidatures?.length > 0 ? 'en_candidature' : 'publiee';
    }
}

// Complète une mission avec tous les champs du modèle et recalcule son statut
// auteurId, client { id, nom }, photos, duree ('< 1h' | 'Environ 2h' | 'Demi-journée'),
// materiel ('fourni' | 'a_apporter'), datePublication, candidatures, bricoleurAccepte,
// etape ('publiee' | 'acceptee' | 'rdv_fixe' | 'en_cours' | 'attente_paiement' | 'terminee'),
// rendezVous, paiement { prix, commission, net, moyen, date },
// avisClient (avis laissé par le client), avisBricoleur (avis laissé par le bricoleur)
export function completerMission(mission) {
    const complete = {
        auteurId: mission.client?.id ?? null,
        photos: mission.photo ? [mission.photo] : [],
        photo: mission.photos?.[0] ?? null,
        duree: 'Environ 2h',
        materiel: 'fourni',
        datePublication: new Date().toISOString(),
        candidatures: [],
        bricoleurAccepte: null,
        etape: 'publiee',
        rendezVous: null,
        paiement: null,
        avisClient: null,
        avisBricoleur: null,
        ...mission,
    };
    return { ...complete, statut: statutDeMission(complete) };
}

// Candidature d'exemple en attente, pour un bricoleur donné
export function candidatureDe(bricoleur, prix) {
    return {
        id: `cand-${bricoleur.id}-${Date.now()}`,
        bricoleur,
        message: bricoleur.message,
        disponibilite: bricoleur.disponibilite,
        tarif: prix,
        statut: 'en_attente',
        date: new Date().toISOString(),
    };
}

// Mission publiée par l'utilisateur avec déjà 3 candidatures (démo rapide)
const MA_MISSION = {
    id: 'moi-1',
    titre: 'Monter un meuble IKEA',
    description: "Une commode MALM 6 tiroirs à monter dans la chambre. Toutes les pièces et la notice sont là.",
    prix: 50,
    quartier: 'Ixelles',
    latitude: 50.8333,
    longitude: 4.3667,
    auteurId: 'moi',
    client: { id: 'moi', nom: 'Moi' },
    duree: 'Environ 2h',
    materiel: 'a_apporter',
    datePublication: joursAvant(1),
    candidatures: BRICOLEURS.map((b, index) => ({ ...candidatureDe(b, 50), id: `cand-demo-${index}` })),
};

// Missions de démonstration (les plus récentes en premier)
const EXEMPLES = [
    {
        id: '1',
        titre: 'Monter une armoire IKEA',
        description: "Armoire PAX 2 portes, livrée hier. Toutes les pièces sont là normalement, j'ai juste pas le courage de m'y mettre seule.",
        prix: 40,
        quartier: 'Ixelles',
        latitude: 50.8333,
        longitude: 4.3667,
        client: { id: 'c1', nom: 'Sofia B.' },
        datePublication: joursAvant(1),
    },
    {
        id: '2',
        titre: 'Fixer une étagère murale',
        description: "Étagère de 1m20 pour le salon, mur en brique je crois. J'ai les chevilles mais pas de perceuse.",
        prix: 18,
        quartier: 'Schaerbeek',
        latitude: 50.867,
        longitude: 4.373,
        client: { id: 'c2', nom: 'Karim L.' },
        datePublication: joursAvant(2),
    },
    {
        id: '3',
        titre: 'Réparer un robinet qui fuit',
        description: 'Le robinet de la cuisine goutte depuis une semaine, ça commence à me rendre fou la nuit. Sûrement juste un joint à changer ?',
        prix: 30,
        quartier: 'Saint-Gilles',
        latitude: 50.8274,
        longitude: 4.3453,
        client: { id: 'c3', nom: 'Mehdi A.' },
        datePublication: joursAvant(3),
    },
    {
        id: '4',
        titre: 'Accrocher 4 cadres dans le couloir',
        description: "Il faut percer et que ce soit bien aligné, moi j'y arrive jamais. Les vis et les chevilles sont déjà achetées.",
        prix: 12,
        quartier: 'Uccle',
        latitude: 50.8003,
        longitude: 4.3365,
        client: { id: 'c4', nom: 'Agnieszka W.' },
        datePublication: joursAvant(4),
    },
    {
        id: '5',
        titre: 'Tailler une haie au fond du jardin',
        description: 'Une haie de 8 mètres environ, pas très haute. Je prête le taille-haie, il faudrait juste emporter les déchets verts au parc à conteneurs.',
        prix: 60,
        quartier: 'Woluwe-Saint-Lambert',
        latitude: 50.849,
        longitude: 4.429,
        etape: 'en_cours',
        client: { id: 'c5', nom: 'Thomas V.' },
        datePublication: joursAvant(5),
    },
    {
        id: '6',
        titre: 'Installer une tringle à rideaux',
        description: "Tringle de 2m pour la chambre, achetée au Brico. Le plafond est un peu haut mais j'ai un escabeau.",
        prix: 22,
        quartier: 'Forest',
        latitude: 50.81,
        longitude: 4.325,
        client: { id: 'c6', nom: 'Fatou D.' },
        datePublication: joursAvant(6),
    },
    {
        id: '7',
        titre: 'Monter une penderie et un bureau',
        description: "Je déménage ce week-end et il me reste ces deux meubles en kit. Ça prend sûrement l'après-midi, d'où le prix.",
        prix: 75,
        quartier: 'Jette',
        latitude: 50.878,
        longitude: 4.326,
        client: { id: 'c7', nom: 'Luca R.' },
        datePublication: joursAvant(7),
    },
    {
        id: '8',
        titre: 'Monter un lit double',
        description: "Lit avec sommier à lattes, la notice c'est que des dessins... Idéalement un samedi matin.",
        prix: 45,
        quartier: 'Etterbeek',
        latitude: 50.8352,
        longitude: 4.389,
        etape: 'terminee',
        client: { id: 'c8', nom: 'Julie D.' },
        datePublication: joursAvant(8),
    },
];

// Missions de démonstration, complétées avec tous les champs du modèle
export const MISSIONS_INITIALES = [MA_MISSION, ...EXEMPLES].map(completerMission);

