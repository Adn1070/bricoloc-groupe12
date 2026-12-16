import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

// Notifications déjà affichées (clé envoyée par le serveur ou l'app, ex. « cand-12-nouvelle »).
// Évite d'avoir 2 fois la même info : une fois par le push du serveur, une fois par la synchro de l'app.
const clesAffichees = new Set();

// Interrupteur général (réglé depuis le Profil) : false = plus aucune notification
let notificationsActives = true;

// Active ou coupe l'envoi des notifications de l'app
export function activerNotifications(actif) {
    notificationsActives = actif;
}

// Indique si les notifications sont activées (pour l'état du Switch)
export function notificationsSontActives() {
    return notificationsActives;
}

// Réglages au démarrage : afficher les notifications même quand l'app est ouverte,
// et créer le canal Android "default" (obligatoire depuis Android 8)
export function configurerNotifications() {
    Notifications.setNotificationHandler({
        handleNotification: async (notification) => {
            const { cle, source } = notification.request.content.data ?? {};
            // Push du serveur déjà affiché par l'app (synchro) : on ne le montre pas une 2e fois
            if (cle && source === 'push' && clesAffichees.has(cle)) {
                return { shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false };
            }
            if (cle) clesAffichees.add(cle);
            return { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false };
        },
    });

    if (Platform.OS === 'android') {
        Notifications.setNotificationChannelAsync('default', {
            name: 'Brico Loc',
            // (l'outil de lint ne voit pas cette valeur, pourtant bien exportée par expo-notifications)
            // eslint-disable-next-line import/namespace
            importance: Notifications.AndroidImportance.DEFAULT,
            lightColor: '#E07A3E',
        }).catch((erreur) => console.log('Canal de notification impossible :', erreur));
    }
}

// Vérifie la permission et la demande si besoin. Renvoie true si elle est accordée.
export async function demanderPermissionNotifications() {
    try {
        const { status } = await Notifications.getPermissionsAsync();
        if (status === 'granted') return true;
        const demande = await Notifications.requestPermissionsAsync();
        return demande.status === 'granted';
    } catch (erreur) {
        console.log('Permission de notification impossible :', erreur);
        return false;
    }
}

// Programme une notification locale dans delaiSecondes (1 s par défaut),
// seulement si les notifications sont activées et autorisées.
// data { ecran, missionId } : écran ouvert quand on touche la notification (voir main-app.js)
export async function envoyerNotification(titre, texte, delaiSecondes, data = {}) {
    if (!notificationsActives) return;
    try {
        const autorisee = await demanderPermissionNotifications();
        if (!autorisee) return;
        // Même info déjà reçue (ex. push du serveur arrivé app fermée, encore dans le centre de notifications)
        if (data.cle) {
            if (clesAffichees.has(data.cle)) return;
            const presentes = await Notifications.getPresentedNotificationsAsync().catch(() => []);
            if (presentes.some((n) => n.request.content.data?.cle === data.cle)) return;
            clesAffichees.add(data.cle);
        }
        await Notifications.scheduleNotificationAsync({
            content: { title: titre, body: texte, data },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: delaiSecondes || 1,
                channelId: 'default',
            },
        });
    } catch (erreur) {
        console.log('Notification impossible :', erreur);
    }
}

// Jeton push du téléphone (« adresse » pour les notifications envoyées par le serveur via Expo).
// Renvoie null si impossible : simulateur, permission refusée, projet pas encore lié à expo.dev (eas init),
// ou Expo Go sur Android (les push n'y marchent plus : il faut l'app compilée).
export async function obtenirJetonPush() {
    try {
        if (!Device.isDevice) return null;
        const autorisee = await demanderPermissionNotifications();
        if (!autorisee) return null;
        const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
        if (!projectId) {
            console.log('[Push] Pas de projectId : lancer « eas init » pour activer les notifications push');
            return null;
        }
        const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
        return data;
    } catch (erreur) {
        console.log('[Push] Jeton push impossible :', erreur?.message ?? erreur);
        return null;
    }
}
