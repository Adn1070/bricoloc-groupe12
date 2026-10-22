// Réglages de la démo, faciles à modifier

// Commission prélevée par la plateforme sur chaque mission (15 %)
export const COMMISSION = 0.15;

// SIMULATION : délais (en secondes) des événements simulés en attendant l'API.
// Raccourcis ou rallonge-les pour la démo.
export const DELAIS = {
    candidature: 6, // entre chaque candidature reçue après une publication
    debutMission: 5, // rendez-vous fixé -> mission en cours
    finMission: 8, // mission en cours -> en attente de paiement
    acceptationBricoleur: 8, // candidature du bricoleur -> acceptée par le client
    paiementClient: 6, // fin du travail -> paiement du client
    avisClient: 4, // paiement -> avis du client
};

// Numéro WhatsApp d'exemple (format international sans "+") — À REMPLACER par le vrai numéro
export const WHATSAPP_NUMERO = '32470000000';
