import { useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';

// Touche ou geste « retour » d'Android. action() renvoie true si elle a fait quelque chose,
// sinon Android quitte l'app comme d'habitude. Rien à faire sur iPhone et sur le web.
export function useRetourAndroid(action) {
    // Toujours la dernière version de l'action, sans relancer l'abonnement
    const actionRef = useRef(action);
    useEffect(() => {
        actionRef.current = action;
    });

    useEffect(() => {
        if (Platform.OS !== 'android') return undefined;
        const abonnement = BackHandler.addEventListener('hardwareBackPress', () => actionRef.current());
        return () => abonnement.remove();
    }, []);
}
