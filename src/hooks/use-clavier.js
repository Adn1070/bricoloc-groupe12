import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

// Renvoie true quand le clavier est ouvert (pour cacher la barre du bas pendant la saisie).
// Téléphone : événements du clavier. Navigateur : la zone visible rétrécit quand le clavier s'ouvre.
export function useClavierOuvert() {
    const [ouvert, setOuvert] = useState(false);

    useEffect(() => {
        if (Platform.OS === 'web') {
            const zone = typeof window !== 'undefined' ? window.visualViewport : null;
            if (!zone) return undefined;
            const verifier = () => setOuvert(window.innerHeight - zone.height > 150);
            zone.addEventListener('resize', verifier);
            return () => zone.removeEventListener('resize', verifier);
        }
        const montrer = Keyboard.addListener('keyboardDidShow', () => setOuvert(true));
        const cacher = Keyboard.addListener('keyboardDidHide', () => setOuvert(false));
        return () => {
            montrer.remove();
            cacher.remove();
        };
    }, []);

    return ouvert;
}
