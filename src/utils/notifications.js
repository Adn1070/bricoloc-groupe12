import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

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
        handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
        }),
    });

    if (Platform.OS === 'android') {
        Notifications.setNotificationChannelAsync('default', {
            name: 'Brico Loc',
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
