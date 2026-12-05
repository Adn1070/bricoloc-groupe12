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
