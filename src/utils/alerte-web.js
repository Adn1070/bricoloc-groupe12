import { Alert, Platform } from 'react-native';

// Sur le web, Alert.alert de React Native n'affiche rien (aucune fenêtre).
// On le remplace par les fenêtres du navigateur : window.alert (info) et window.confirm (choix).
// Sur iPhone / Android, ce fichier ne change rien.
if (Platform.OS === 'web' && typeof window !== 'undefined') {
    Alert.alert = (titre, message, boutons = []) => {
        const texte = [titre, message].filter(Boolean).join('\n\n');
        const annuler = boutons.find((b) => b.style === 'cancel');
        const actions = boutons.filter((b) => b.style !== 'cancel');

        // Simple information (0 ou 1 bouton sans choix à faire)
        if (actions.length <= 1 && !annuler) {
            window.alert(texte);
            actions[0]?.onPress?.();
            return;
        }
        // Une action à confirmer (ex. « Accepter ce bricoleur ? »)
        if (actions.length === 1) {
            if (window.confirm(texte)) actions[0].onPress?.();
            else annuler?.onPress?.();
            return;
        }
        // Plusieurs choix (ex. appareil photo / galerie) : proposés un par un
        for (const action of actions) {
            if (window.confirm(`${texte}\n\n→ ${action.text} ?`)) {
                action.onPress?.();
                return;
            }
        }
        annuler?.onPress?.();
    };
}
