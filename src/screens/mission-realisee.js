import Bouton from '../components/bouton';
import EcranResultat, { CercleSucces } from '../components/ecran-resultat';
import { JOURS_LIBERATION } from '../data/config';
import { useMissions } from '../missions';

// Le bricoleur a signalé la fin du travail : on attend la confirmation du client,
// qui libère le paiement réservé (sinon il est versé automatiquement après 3 jours).
export default function MissionRealiseeScreen({ missionId, nav }) {
    const { trouverMission } = useMissions();
    const mission = trouverMission(missionId);

    return (
        <EcranResultat
            visuel={<CercleSucces />}
            titre="Mission réalisée !"
            texte={`Le client doit maintenant confirmer le travail pour libérer ton paiement. Sans réponse, il est versé automatiquement après ${JOURS_LIBERATION} jours.`}
        >
            <Bouton titre="Voir les détails" variante="secondaire" onPress={() => nav.ouvrir('suivi', { missionId }, { remplacer: true })} />
            <Bouton
                titre="Contacter le client"
                variante="plein"
                icone="message-circle"
                onPress={() =>
                    nav.ouvrirChat(mission?.client?.nom, mission?.titre, {
                        missionIdServeur: mission?.idServeur,
                        autreIdServeur: mission?.client?.idServeur,
                    })
                }
            />
        </EcranResultat>
    );
}
