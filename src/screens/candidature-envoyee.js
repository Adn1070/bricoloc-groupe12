import Bouton from '../components/bouton';
import EcranResultat, { CercleSucces } from '../components/ecran-resultat';

// Confirmation après l'envoi d'une candidature (bricoleur)
export default function CandidatureEnvoyeeScreen({ missionId, nav }) {
    return (
        <EcranResultat
            visuel={<CercleSucces icone="send" />}
            titre="Ta candidature est envoyée !"
            texte="Tu seras prévenu dès que le client répond."
        >
            <Bouton titre="Voir la mission" onPress={() => nav.ouvrir('detail', { missionId }, { remplacer: true })} />
            <Bouton titre="Retour à l'accueil" variante="secondaire" onPress={nav.retourAccueil} />
        </EcranResultat>
    );
}
