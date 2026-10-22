import { Alert, Linking } from 'react-native';
import { WHATSAPP_NUMERO } from '../data/config';

// Ouvre WhatsApp avec un message prérempli (Alert si WhatsApp ne s'ouvre pas)
export async function ouvrirWhatsApp(message = '') {
    const url = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(message)}`;
    try {
        await Linking.openURL(url);
    } catch {
        Alert.alert('WhatsApp indisponible', "Impossible d'ouvrir WhatsApp sur cet appareil.");
    }
}
