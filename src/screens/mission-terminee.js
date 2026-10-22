import Bouton from '../components/bouton';
import EcranResultat, { CercleSucces } from '../components/ecran-resultat';

// Fin de mission côté client, après le paiement
export default function MissionTermineeScreen({ missionId, nav }) {
    return (
        <EcranResultat
            visuel={<CercleSucces />}
            titre="Mission terminée !"
            texte="Merci pour votre confiance. Vous pouvez laisser un avis."
        >
            <Bouton titre="Laisser un avis" onPress={() => nav.ouvrir('evaluation', { missionId }, { remplacer: true })} />
            <Bouton titre="Retour à l'accueil" variante="secondaire" onPress={nav.retourAccueil} />
        </EcranResultat>
    );
}
