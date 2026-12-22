// Activité de l'utilisateur, calculée uniquement à partir des vraies missions (base de données)

// Avis reçus : avis des clients sur mes services + avis des bricoleurs sur mes missions
export function avisRecus(missions) {
    const avis = [];
    missions.forEach((m) => {
        if (m.bricoleurAccepte?.id === 'moi' && m.avisClient) {
            avis.push({ id: `${m.id}-client`, titre: m.titre, auteur: m.client?.nom, ...m.avisClient });
        }
        if (m.auteurId === 'moi' && m.avisBricoleur) {
            avis.push({ id: `${m.id}-bricoleur`, titre: m.titre, auteur: m.bricoleurAccepte?.nom, ...m.avisBricoleur });
        }
    });
    // Les plus récents en premier
    return avis.sort((a, b) => new Date(b.date) - new Date(a.date));
}

// Paiements reçus comme bricoleur : argent vraiment versé (pas seulement réservé)
export function paiementsRecus(missions) {
    const paiements = [];
    missions.forEach((m) => {
        if (m.bricoleurAccepte?.id === 'moi' && m.paiement?.statut === 'paye') {
            paiements.push({ id: m.id, titre: m.titre, date: m.paiement.date, net: m.paiement.net });
        }
    });
    return paiements.sort((a, b) => new Date(b.date) - new Date(a.date));
}

// Statistiques du profil : note moyenne, nombre d'avis, missions réalisées / publiées, gains
export function statistiques(missions) {
    const avis = avisRecus(missions);
    const paiements = paiementsRecus(missions);
    const somme = avis.reduce((total, a) => total + a.note, 0);
    return {
        note: avis.length > 0 ? somme / avis.length : 0,
        nbAvis: avis.length,
        realisees: paiements.length,
        publiees: missions.filter((m) => m.auteurId === 'moi').length,
        gains: paiements.reduce((total, p) => total + p.net, 0),
    };
}

// 4.8 -> "4,8"
export function formaterNote(note) {
    return note.toFixed(1).replace('.', ',');
}

// Date ISO -> "22 octobre 2026"
export function formaterDate(dateIso) {
    return new Date(dateIso).toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' });
}
