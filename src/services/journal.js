// =============================================================
// journal.js — Journal des bugs
// Dès qu'un problème arrive (plantage, erreur, appel API raté), il est
// envoyé au serveur (journal.php) et enregistré dans la table Journal_Erreur.
// Le rapport se lit ensuite sur rapport.php ou dans phpMyAdmin.
// =============================================================
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const URL_JOURNAL = 'https://mobile12.mob23.ephec.be/api/journal.php';

// Infos ajoutées à chaque bug pour savoir qui, où et sur quel appareil
let utilisateurId = null;
let ecranActuel = null;
// Évite d'envoyer 50 fois le même bug d'affilée
const derniersEnvois = new Map();

export function definirUtilisateurJournal(id) {
    utilisateurId = id ?? null;
}

export function definirEcranJournal(nom) {
    ecranActuel = nom ?? null;
}

// Enregistre un bug. niveau : 'erreur' | 'plantage' | 'api'
// Ne fait jamais planter l'app, même si l'envoi échoue.
export function journaliser(niveau, message, details) {
    try {
        const texte = String(message || 'Erreur inconnue');
        const cle = `${niveau}:${texte}`;
        const maintenant = Date.now();
        if (maintenant - (derniersEnvois.get(cle) || 0) < 30000) return; // même bug il y a moins de 30 s
        derniersEnvois.set(cle, maintenant);

        // Visible aussi dans le terminal Expo pendant le développement
        console.log(`[BUG ${niveau}] ${texte}`);

        fetch(URL_JOURNAL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                niveau,
                message: texte,
                details: typeof details === 'string' ? details : JSON.stringify(details ?? null),
                ecran: ecranActuel,
                plateforme: `${Platform.OS} ${Platform.Version}`,
                version_app: Constants.expoConfig?.version ?? '?',
                utilisateur_id: utilisateurId,
            }),
        }).catch(() => {}); // pas de réseau : tant pis, on n'insiste pas
    } catch {
        // le journal ne doit jamais provoquer de bug lui-même
    }
}

// À appeler une fois au démarrage : attrape les plantages JavaScript non prévus
export function installerJournal() {
    const ancien = global.ErrorUtils?.getGlobalHandler?.();
    global.ErrorUtils?.setGlobalHandler?.((erreur, fatal) => {
        journaliser(fatal ? 'plantage' : 'erreur', erreur?.message, erreur?.stack);
        ancien?.(erreur, fatal); // on garde l'écran rouge d'Expo en développement
    });
}
