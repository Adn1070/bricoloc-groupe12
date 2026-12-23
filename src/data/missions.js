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
        case 'annulee':
            return 'annulee';
        default:
            return nombreCandidatures(mission) > 0 ? 'en_candidature' : 'publiee';
    }
}

// Nombre de candidatures d'une mission. Pour la mission d'un autre client, l'app ne connaît
// que la mienne : on prend donc aussi le total compté par le serveur.
export function nombreCandidatures(mission) {
    return Math.max(mission.candidatures?.length ?? 0, mission.nbCandidaturesServeur ?? 0);
}

// Écran à ouvrir quand on touche une mission (accueil client, Mes missions),
// selon son avancement et selon que je suis le client ou le bricoleur
export function ecranDeMission(mission, modeBricoleur) {
    const suisAccepte = mission.bricoleurAccepte?.id === 'moi';
    // Problème signalé : le suivi montre les deux versions et la décision
    if (mission.litige && (suisAccepte || !modeBricoleur)) return 'suivi';
    if (['publiee', 'annulee'].includes(mission.etape) || (modeBricoleur && !suisAccepte)) return 'detail';
    if (['acceptee', 'rdv_fixe', 'en_cours'].includes(mission.etape)) return 'suivi';
    if (modeBricoleur) return mission.etape === 'terminee' ? 'paiement-recu' : 'mission-realisee';
    return mission.etape === 'attente_paiement' ? 'paiement' : 'suivi';
}

// L'argent du client est-il bloqué en attendant la fin du travail ?
export function paiementReserve(mission) {
    return mission.paiement?.statut === 'reserve';
}

// Motifs proposés au client quand il signale un problème (mêmes clés que litige.php)
export const MOTIFS_LITIGE = [
    { key: 'pas_fini', label: "Le travail n'est pas fini" },
    { key: 'mal_fait', label: 'Le travail est mal fait' },
    { key: 'absent', label: "Le bricoleur n'est pas venu" },
    { key: 'degats', label: 'Il y a des dégâts chez moi' },
    { key: 'autre', label: 'Autre problème' },
];
export const libelleMotif = (cle) => MOTIFS_LITIGE.find((m) => m.key === cle)?.label ?? 'Autre problème';

// Un problème est-il signalé et pas encore tranché ? (l'argent reste bloqué)
export function litigeOuvert(mission) {
    return mission.litige?.statut === 'ouvert';
}

// Complète une mission avec tous les champs du modèle et recalcule son statut
// auteurId, client { id, nom }, photos, duree ('< 1h' | 'Environ 2h' | 'Demi-journée'),
// materiel ('fourni' | 'a_apporter'), datePublication, candidatures, bricoleurAccepte,
// etape ('publiee' | 'acceptee' | 'rdv_fixe' | 'en_cours' | 'attente_paiement' | 'terminee' | 'annulee'),
// rendezVous, dateFinTravail,
// paiement { prix, commission, net, moyen, statut: 'reserve' | 'litige' | 'paye' | 'rembourse', date },
// litige { statut: 'ouvert' | 'paye' | 'rembourse', motif, description, photo, reponse, decision },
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
        litige: null,
        avisClient: null,
        avisBricoleur: null,
        ...mission,
    };
    return { ...complete, statut: statutDeMission(complete) };
}
