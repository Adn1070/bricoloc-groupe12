// =============================================================
// session.web.js — Version navigateur de session.js
// Le Keychain (expo-secure-store) n'existe pas sur le web :
// le token et le profil sont gardés dans le localStorage du navigateur.
// =============================================================

const CLE_JETON = 'bricoloc_jeton';
const CLE_UTILISATEUR = 'bricoloc_utilisateur';

// Enregistre le token et le profil après connexion ou inscription
export async function sauverSession(jeton, utilisateur) {
    try {
        localStorage.setItem(CLE_JETON, jeton);
        localStorage.setItem(CLE_UTILISATEUR, JSON.stringify(utilisateur));
    } catch {
        // Navigation privée : la session ne sera simplement pas gardée
    }
}

// Relit la session au chargement de la page (null si personne n'est connecté)
export async function lireSession() {
    try {
        const jeton = localStorage.getItem(CLE_JETON);
        const texte = localStorage.getItem(CLE_UTILISATEUR);
        if (!jeton || !texte) return null;
        return { jeton, utilisateur: JSON.parse(texte) };
    } catch {
        return null;
    }
}

// Déconnexion : on efface le token du navigateur
export async function effacerSession() {
    try {
        localStorage.removeItem(CLE_JETON);
        localStorage.removeItem(CLE_UTILISATEUR);
    } catch {
        // rien à effacer
    }
}
