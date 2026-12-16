import Bouton from '../components/bouton';
import EcranResultat, { CercleOrange, CercleSucces } from '../components/ecran-resultat';
import { useMissions } from '../missions';

// Fin de mission : côté client (après le paiement) ou côté bricoleur (après le paiement reçu)
export default function MissionTermineeScreen({ missionId, nav }) {
    const { trouverMission } = useMissions();
    const mission = trouverMission(missionId);
    const modeBricoleur = mission?.auteurId !== 'moi';

    // Côté bricoleur : consulter l'avis du client (dès qu'il est arrivé)
    if (modeBricoleur) {
        return (
            <EcranResultat
                visuel={<CercleOrange icone="award" />}
                titre="Mission terminée !"
                texte="Merci pour ton travail ! Tu peux voir l'avis du client et chercher d'autres missions."
            >
                <Bouton
                    titre="Voir l'avis du client"
                    icone="star"
                    onPress={() => nav.ouvrir('avis-client', { missionId })}
                    desactive={!mission?.avisClient}
                />
                {!mission?.avisBricoleur && (
                    <Bouton titre="Noter le client" variante="secondaire" onPress={() => nav.ouvrir('evaluation', { missionId })} />
                )}
                <Bouton titre="Retour à l'accueil" variante="secondaire" onPress={nav.retourAccueil} />
            </EcranResultat>
        );
    }

    // Côté client : laisser un avis sur le bricoleur
    return (
        <EcranResultat
            visuel={<CercleSucces />}
            titre="Mission terminée !"
            texte="Merci pour ta confiance. Tu peux laisser un avis au bricoleur."
        >
            <Bouton titre="Laisser un avis" onPress={() => nav.ouvrir('evaluation', { missionId }, { remplacer: true })} />
            <Bouton titre="Retour à l'accueil" variante="secondaire" onPress={nav.retourAccueil} />
        </EcranResultat>
    );
}
