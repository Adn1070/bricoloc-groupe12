// Réglages de la démo, faciles à modifier

// Commission prélevée par la plateforme sur chaque mission (15 %)
export const COMMISSION = 0.15;

// Sans réponse du client, le paiement réservé est versé après ce nombre de jours
// (même valeur que JOURS_LIBERATION dans commun.php, côté serveur)
export const JOURS_LIBERATION = 3;

// Prix maximum d'une mission et d'un tarif proposé (même limite que le serveur)
export const PRIX_MAX = 5000;

// Âge minimum : 16 ans pour un client, 18 ans dès qu'on travaille comme bricoleur
export const AGE_CLIENT = 16;
export const AGE_BRICOLEUR = 18;
export const ageMinimum = (role) => (role === 'client' ? AGE_CLIENT : AGE_BRICOLEUR);
