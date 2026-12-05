// =============================================================
// notifications.web.js — Version navigateur de notifications.js
// expo-notifications ne fonctionne pas sur le web. Ici :
//  1. une bannière s'affiche dans l'app à chaque nouveauté (toujours, sans autorisation) ;
//  2. si l'utilisateur a autorisé les notifications (interrupteur du Profil) et que l'app
//     n'est pas à l'écran, une vraie notification du navigateur / de l'iPhone s'affiche
//     (sur iPhone : seulement pour le site ajouté à l'écran d'accueil, iOS 16.4 ou plus).
// Limite : app complètement fermée = pas de notification (il faudrait le « Web Push » côté serveur).
// =============================================================
import { afficherBanniere } from './banniere';

let notificationsActives = true;
// Nouveautés déjà affichées (évite les doublons)
const clesAffichees = new Set();

const navigateurCompatible = () => typeof window !== 'undefined' && 'Notification' in window;

// Petit « service worker » : nécessaire pour afficher une notification sur Android et sur iPhone
let enregistrement = null;
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker
        .register('/sw.js')
        .then((r) => {
            enregistrement = r;
        })
        .catch((e) => console.log('Service worker indisponible :', e?.message));
}

// Interrupteur « Notifications » du Profil. L'activer demande l'autorisation au navigateur
// (sur iPhone, la demande doit venir d'un appui de l'utilisateur : c'est le cas ici).
export function activerNotifications(actif) {
    notificationsActives = actif;
    if (actif) demanderPermissionNotifications();
}

export function notificationsSontActives() {
    return notificationsActives;
}

// Rien à configurer sur le web
export function configurerNotifications() {}

// Demande l'autorisation au navigateur. Renvoie true si elle est accordée.
export async function demanderPermissionNotifications() {
    if (!navigateurCompatible()) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    try {
        return (await Notification.requestPermission()) === 'granted';
    } catch {
        return false;
    }
}

// Nouveauté : bannière dans l'app, et notification système si l'app n'est pas à l'écran
export async function envoyerNotification(titre, texte, _delaiSecondes, data = {}) {
    if (!notificationsActives) return;
    if (data.cle) {
        if (clesAffichees.has(data.cle)) return;
        clesAffichees.add(data.cle);
    }
    afficherBanniere({ titre, texte, data });

    const horsEcran = typeof document !== 'undefined' && document.visibilityState !== 'visible';
    if (!horsEcran || !navigateurCompatible() || Notification.permission !== 'granted') return;
    try {
        if (enregistrement) {
            await enregistrement.showNotification(titre, { body: texte, icon: '/icon-192.png', badge: '/icon-192.png', data });
        } else {
            new Notification(titre, { body: texte, icon: '/icon-192.png' });
        }
    } catch (e) {
        console.log('Notification du navigateur impossible :', e?.message);
    }
}

// Pas de jeton push Expo sur le web
export async function obtenirJetonPush() {
    return null;
}
