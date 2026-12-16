import { Alert, Linking } from 'react-native';

// Numéro au format WhatsApp : chiffres seulement, avec l'indicatif belge (32) si le numéro commence par 0
export function numeroWhatsApp(telephone) {
    const chiffres = (telephone || '').replace(/[^0-9]/g, '');
    if (!chiffres) return null;
    if ((telephone || '').trim().startsWith('+')) return chiffres;
    if (chiffres.startsWith('00')) return chiffres.slice(2);
    if (chiffres.startsWith('0')) return `32${chiffres.slice(1)}`;
    return chiffres;
}

// Ouvre WhatsApp avec un message prérempli.
// telephone : numéro de l'autre personne (donné par le serveur après l'acceptation) ;
// sans numéro, WhatsApp s'ouvre et laisse choisir le contact.
export async function ouvrirWhatsApp(message = '', telephone = null) {
    const numero = numeroWhatsApp(telephone);
    const url = `https://wa.me/${numero ?? ''}?text=${encodeURIComponent(message)}`;
    try {
        await Linking.openURL(url);
    } catch {
        Alert.alert('WhatsApp indisponible', "Impossible d'ouvrir WhatsApp sur cet appareil.");
    }
}
