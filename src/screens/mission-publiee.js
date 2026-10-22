import { useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import Bouton from '../components/bouton';
import EcranResultat, { CercleSucces } from '../components/ecran-resultat';

// Confirmation après la publication d'une mission
export default function MissionPublieeScreen({ missionId, nav }) {
    // Vibration de succès à l'arrivée sur l'écran
    useEffect(() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, []);

    return (
        <EcranResultat
            visuel={<CercleSucces />}
            titre="Votre mission a été publiée !"
            texte="Vous recevrez une notification lorsqu'un bricoleur candidatera."
        >
            <Bouton titre="Voir ma mission" onPress={() => nav.ouvrir('detail', { missionId }, { remplacer: true })} />
            <Bouton titre="Retour à l'accueil" variante="secondaire" onPress={nav.retourAccueil} />
        </EcranResultat>
    );
}
