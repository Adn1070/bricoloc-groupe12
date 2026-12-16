import Avatar from '../components/avatar';
import Bouton from '../components/bouton';
import EcranResultat from '../components/ecran-resultat';
import { useMissions } from '../missions';
import { ouvrirWhatsApp } from '../utils/whatsapp';

// Confirmation après l'acceptation d'un bricoleur
export default function BricoleurAccepteScreen({ missionId, nav }) {
    const { trouverMission } = useMissions();
    const mission = trouverMission(missionId);
    const nom = mission?.bricoleurAccepte?.nom ?? 'Le bricoleur';

    return (
        <EcranResultat
            visuel={<Avatar nom={nom} taille={112} />}
            titre={`${nom} a été accepté !`}
            texte="Tu peux maintenant échanger avec lui et fixer le rendez-vous."
        >
            <Bouton titre="Ouvrir le chat" icone="message-circle" onPress={() =>
                    nav.ouvrirChat(nom, mission?.titre, {
                        missionIdServeur: mission?.idServeur,
                        autreIdServeur: mission?.bricoleurAccepte?.idServeur,
                    })
                } />
            <Bouton
                titre="Contacter via WhatsApp"
                variante="positif"
                onPress={() =>
                    ouvrirWhatsApp(
                        `Bonjour ${nom}, c'est pour la mission « ${mission?.titre} » sur Brico Loc.`,
                        mission?.bricoleurAccepte?.telephone
                    )
                }
            />
        </EcranResultat>
    );
}
