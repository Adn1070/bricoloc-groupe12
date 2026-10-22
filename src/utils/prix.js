import { COMMISSION } from '../data/config';

// 50 -> "50,00 €"
export function formaterPrix(montant) {
    return `${Number(montant).toFixed(2).replace('.', ',')} €`;
}

// Détail d'un paiement : prix payé par le client, commission et net pour le bricoleur
export function calculerMontants(prix) {
    const commission = Math.round(prix * COMMISSION * 100) / 100;
    return { prix, commission, net: Math.round((prix - commission) * 100) / 100 };
}
