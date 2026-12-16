// =============================================================
// session.js — Garde le jeton de connexion dans le téléphone
// Grâce à ça, l'utilisateur reste connecté quand il rouvre l'app.
// SecureStore = coffre-fort chiffré du téléphone (Keychain sur iPhone).
// =============================================================
import * as SecureStore from 'expo-secure-store';

const CLE_JETON = 'bricoloc_jeton';
const CLE_UTILISATEUR = 'bricoloc_utilisateur';

// Enregistre le jeton et le profil après connexion ou inscription
export async function sauverSession(jeton, utilisateur) {
    await SecureStore.setItemAsync(CLE_JETON, jeton);
    await SecureStore.setItemAsync(CLE_UTILISATEUR, JSON.stringify(utilisateur));
}

// Relit la session au démarrage de l'app (null si personne n'est connecté)
export async function lireSession() {
    try {
        const jeton = await SecureStore.getItemAsync(CLE_JETON);
        const texte = await SecureStore.getItemAsync(CLE_UTILISATEUR);
        if (!jeton || !texte) return null;
        return { jeton, utilisateur: JSON.parse(texte) };
    } catch {
        return null;
    }
}

// Déconnexion : on efface le jeton du téléphone
export async function effacerSession() {
    await SecureStore.deleteItemAsync(CLE_JETON);
    await SecureStore.deleteItemAsync(CLE_UTILISATEUR);
}

// Missions mises en favori (cœur), par compte : liste d'id en base
export async function lireFavoris(idUtilisateur) {
    try {
        const texte = await SecureStore.getItemAsync(`bricoloc_favoris_${idUtilisateur}`);
        return texte ? JSON.parse(texte) : [];
    } catch {
        return [];
    }
}

export async function sauverFavoris(idUtilisateur, ids) {
    try {
        await SecureStore.setItemAsync(`bricoloc_favoris_${idUtilisateur}`, JSON.stringify(ids));
    } catch {
        // pas grave : les favoris resteront seulement pour cette ouverture de l'app
    }
}
