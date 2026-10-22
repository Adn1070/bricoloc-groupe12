// Met un texte en minuscules et retire les accents ("Étagère" -> "etagere")
export function normaliser(texte = '') {
    return texte
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase();
}
