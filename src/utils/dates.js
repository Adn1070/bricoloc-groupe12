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
