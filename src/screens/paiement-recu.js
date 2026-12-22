import { View, Text, StyleSheet } from 'react-native';
import Bouton from '../components/bouton';
import EcranResultat, { CercleSucces } from '../components/ecran-resultat';
import { COMMISSION } from '../data/config';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { calculerMontants, formaterPrix } from '../utils/prix';
import Introuvable from '../components/introuvable';

// Paiement reçu par le bricoleur, avec le récapitulatif des montants
export default function PaiementRecuScreen({ missionId, nav }) {
    const { colors } = useTheme();
    const { trouverMission } = useMissions();
    const mission = trouverMission(missionId);
    if (!mission) return <Introuvable onBack={nav.retour} />;

    // Montants enregistrés au paiement, sinon calculés avec la commission
    const { prix, commission, net } = mission.paiement ?? calculerMontants(mission.prix);

    // Récapitulatif : prix, commission, puis montant reçu sur fond vert clair
    const recap = (
        <View style={[styles.carte, { backgroundColor: colors.surface, borderColor: colors.bordure }]}>
            <View style={styles.ligne}>
                <Text style={[styles.label, { color: colors.texteSecondaire }]}>Prix de la mission</Text>
                <Text style={[styles.montant, { color: colors.texte }]}>{formaterPrix(prix)}</Text>
            </View>
            <View style={styles.ligne}>
                <Text style={[styles.label, { color: colors.texteSecondaire }]}>
                    Commission plateforme ({Math.round(COMMISSION * 100)} %)
                </Text>
                <Text style={[styles.montant, { color: colors.texte }]}>−{formaterPrix(commission)}</Text>
            </View>
            <View style={[styles.ligne, styles.recu, { backgroundColor: colors.vertPale }]}>
                <Text style={[styles.label, styles.recuTexte]}>Montant reçu</Text>
                <Text style={[styles.montant, styles.recuTexte]}>{formaterPrix(net)}</Text>
            </View>
        </View>
    );

    return (
        <EcranResultat
            visuel={<CercleSucces />}
            titre="Paiement reçu !"
            texte="La mission est terminée et le paiement réservé t'a été versé (paiement simulé pour l'instant)."
            contenu={recap}
        >
            <Bouton titre="Voir le détail" onPress={() => nav.ouvrir('mission-terminee', { missionId })} />
        </EcranResultat>
    );
}

const styles = StyleSheet.create({
    carte: { alignSelf: 'stretch', borderWidth: 1, borderRadius: 14, padding: 8, marginTop: 24 },
    ligne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: 8 },
    label: { ...TYPO.texte, flex: 1 },
    montant: TYPO.texte,
    recu: { borderRadius: 10, marginTop: 4 },
    recuTexte: { fontFamily: FONTS.bold, fontSize: 16, color: JOUR.vert },
});
