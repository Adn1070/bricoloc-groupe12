// "aujourd'hui", "hier", "il y a 3 jours" à partir d'une date ISO
export function ilYA(dateIso) {
    if (!dateIso) return '';
    const jours = Math.floor((Date.now() - new Date(dateIso).getTime()) / 86400000);
    if (jours <= 0) return "aujourd'hui";
    if (jours === 1) return 'hier';
    return `il y a ${jours} jours`;
}

// Date ISO d'il y a n jours (pour les données d'exemple)
export function joursAvant(n) {
    return new Date(Date.now() - n * 86400000).toISOString();
}

// --- Disponibilité précise (calendrier de candidature) ---

const JOURS_COURTS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

// Nombre de jours entre aujourd'hui et une date (0 = aujourd'hui, 1 = demain)
function joursDepuisAujourdhui(date) {
    const debut = new Date();
    debut.setHours(0, 0, 0, 0);
    const jour = new Date(date);
    jour.setHours(0, 0, 0, 0);
    return Math.round((jour - debut) / 86400000);
}

// « aujourd'hui à 14h », « demain à 9h30 », « mar. 25 nov. à 18h »
export function formaterDispo(date) {
    if (!date) return '';
    const d = new Date(date);
    const minutes = d.getMinutes() ? String(d.getMinutes()).padStart(2, '0') : '';
    const heure = `${d.getHours()}h${minutes}`;
    const ecart = joursDepuisAujourdhui(d);
    if (ecart === 0) return `aujourd'hui à ${heure}`;
    if (ecart === 1) return `demain à ${heure}`;
    return `${JOURS_COURTS[d.getDay()]} ${d.getDate()} ${MOIS_COURTS[d.getMonth()]} à ${heure}`;
}

// Code de la base (ENUM) déduit de la date : aujourdhui, demain ou cette_semaine
export function codeDisponibilite(date) {
    const ecart = joursDepuisAujourdhui(date);
    if (ecart <= 0) return 'aujourdhui';
    if (ecart === 1) return 'demain';
    return 'cette_semaine';
}

// Date du téléphone -> texte MySQL « 2026-11-25 14:00:00 » (heure locale de Bruxelles)
export function versDateSql(date) {
    const d = new Date(date);
    const deux = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())} ${deux(d.getHours())}:${deux(d.getMinutes())}:00`;
}

// Texte MySQL -> date du téléphone (lue comme heure locale)
export function depuisDateSql(texte) {
    return texte ? new Date(texte.replace(' ', 'T')) : null;
}

// --- Date de naissance (inscription) ---

// Ajoute les barres pendant la saisie : « 14052001 » -> « 14/05/2001 »
export function masqueNaissance(texte) {
    const c = texte.replace(/\D/g, '').slice(0, 8);
    return [c.slice(0, 2), c.slice(2, 4), c.slice(4)].filter(Boolean).join('/');
}

// « 14/05/2001 » -> « 2001-05-14 » (format de la base), ou null si la date n'existe pas
export function naissanceVersSql(texte) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texte);
    if (!m) return null;
    const [, j, mois, a] = m;
    const d = new Date(Number(a), Number(mois) - 1, Number(j));
    // Le 31/02 deviendrait le 3 mars : on vérifie que le jour et le mois n'ont pas changé
    const existe = Number(a) >= 1900 && d.getDate() === Number(j) && d.getMonth() === Number(mois) - 1;
    return existe ? `${a}-${mois}-${j}` : null;
}

// « 2001-05-14 » -> « 14/05/2001 »
export function afficherNaissance(sql) {
    return sql ? sql.split('-').reverse().join('/') : '';
}

// Âge aujourd'hui : on retire un an si l'anniversaire n'est pas encore passé
export function ageDepuis(sql) {
    const [a, m, j] = sql.split('-').map(Number);
    const auj = new Date();
    const passe = auj.getMonth() + 1 > m || (auj.getMonth() + 1 === m && auj.getDate() >= j);
    return auj.getFullYear() - a - (passe ? 0 : 1);
}
