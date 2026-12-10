import Bouton from '../components/bouton';
import EcranResultat, { CercleSucces } from '../components/ecran-resultat';
import { useMissions } from '../missions';

// Le bricoleur a signalé la fin du travail : on attend la validation du client.
// (Le client valide et paie ensuite depuis son téléphone ; le bricoleur est prévenu par notification)
export default function MissionRealiseeScreen({ missionId, nav }) {
    const { trouverMission } = useMissions();
    const mission = trouverMission(missionId);

    return (
        <EcranResultat
            visuel={<CercleSucces />}
            titre="Mission réalisée !"
            texte="Le client doit maintenant confirmer la fin de la mission pour procéder au paiement."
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
