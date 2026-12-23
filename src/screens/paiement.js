import { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather, FontAwesome } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from '../components/bouton';
import EnTete from '../components/en-tete';
import MiniCarteMission from '../components/mini-carte-mission';
import { COMMISSION, JOURS_LIBERATION } from '../data/config';
import { litigeOuvert, paiementReserve } from '../data/missions';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { calculerMontants, formaterPrix } from '../utils/prix';
import Introuvable from '../components/introuvable';

// Moyens de paiement proposés (icône Feather ou FontAwesome)
const MOYENS = [
    { key: 'carte', label: 'Carte bancaire', icone: 'credit-card', famille: 'feather' },
    { key: 'paypal', label: 'PayPal', icone: 'paypal', famille: 'fontawesome' },
    { key: 'apple_pay', label: 'Apple Pay', icone: 'apple', famille: 'fontawesome' },
];

// Textes de l'écran selon le moment :
// reserver = avant le travail (argent bloqué), liberer = après (argent versé),
// payer = ancienne mission commencée sans réservation
const TEXTES = {
    reserver: {
        titre: 'Réserver le paiement',
        bouton: 'Réserver le paiement',
        total: 'Montant réservé',
        info: "L'argent est bloqué, pas encore versé. Le bricoleur sait qu'il sera payé et peut commencer. Tu confirmeras une fois le travail terminé.",
    },
    liberer: {
        titre: 'Confirmer la mission',
        bouton: 'Confirmer et libérer le paiement',
        total: 'Montant déjà réservé',
        info: `Vérifie le travail, puis confirme : l'argent sera versé au bricoleur. Sans réponse de ta part, il est versé automatiquement ${JOURS_LIBERATION} jours après la fin du travail.`,
    },
    // Problème signalé, puis réglé entre eux : le client peut quand même payer
    litige: {
        titre: 'Problème réglé',
        bouton: 'Payer le bricoleur',
        total: 'Montant bloqué',
        info: "Confirme seulement si vous vous êtes mis d'accord : l'argent est versé au bricoleur et le litige se ferme. C'est définitif.",
    },
    payer: {
        titre: 'Paiement',
        bouton: 'Valider et payer',
        total: 'Total à payer',
        info: "Le travail est terminé : vérifie-le, puis paie le bricoleur.",
    },
};

// Paiement de la mission par le client, en deux temps : réserver, puis libérer
export default function PaiementScreen({ missionId, nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { trouverMission, reserverPaiement, libererPaiement } = useMissions();
    const [moyen, setMoyen] = useState('carte');
    const [enCours, setEnCours] = useState(false);
    const mission = trouverMission(missionId);
    if (!mission) return <Introuvable onBack={nav.retour} />;

    const reserve = paiementReserve(mission);
    const litige = litigeOuvert(mission);
    const mode = litige ? 'litige' : mission.etape === 'attente_paiement' ? (reserve ? 'liberer' : 'payer') : 'reserver';
    const textes = TEXTES[mode];
    // Rien à faire ici : déjà réservé et travail pas fini, ou mission terminée / annulée
    const inactif = mode === 'reserver' && (mission.etape !== 'rdv_fixe' || reserve);

    // Montants enregistrés à la réservation, sinon calculés avec la commission de la plateforme
    const { prix, commission, net } = mission.paiement ?? calculerMontants(mission.prix);

    // Choix du moyen de paiement
    const choisirMoyen = (cle) => {
        Haptics.selectionAsync();
        setMoyen(cle);
    };

    // Enregistré sur le serveur (suivi.php), qui calcule la commission de 15 %.
    // Pas de vraie transaction bancaire pour l'instant (Stripe en mode test prévu).
    const payer = async () => {
        setEnCours(true);
        const ok = await (mode === 'reserver' ? reserverPaiement : libererPaiement)(mission.id, moyen);
        setEnCours(false);
        if (!ok) return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        nav.ouvrir(mode === 'reserver' ? 'suivi' : 'mission-terminee', { missionId }, { remplacer: true });
    };

    // Une ligne du récapitulatif
    const ligne = (label, montant, { negatif = false, total = false } = {}) => (
        <View style={styles.ligne}>
            <Text style={[styles.ligneLabel, total && styles.total]}>{label}</Text>
            <Text style={[styles.ligneMontant, total && styles.total]}>
                {negatif ? `- ${formaterPrix(montant)}` : formaterPrix(montant)}
            </Text>
        </View>
    );

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
        >
            <EnTete titre={textes.titre} onBack={nav.retour} />

            <MiniCarteMission mission={mission} ligne={`Avec ${mission.bricoleurAccepte?.nom ?? 'le bricoleur'}`} />

            {/* Ce qui va se passer avec l'argent */}
            <View style={styles.info}>
                <Feather name="info" size={16} color={JOUR.terracotta} />
                <Text style={styles.infoTexte}>{textes.info}</Text>
            </View>

            {/* Récapitulatif des montants */}
            <Text style={styles.sectionTitre}>Récapitulatif</Text>
            <View style={styles.carte}>
                {ligne('Prix de la mission', prix)}
                {ligne(`Commission plateforme (${Math.round(COMMISSION * 100)} %)`, commission, { negatif: true })}
                {ligne('Montant net pour le bricoleur', net)}
                <View style={styles.separateur} />
                {ligne(textes.total, prix, { total: true })}
            </View>

            {/* Choix du moyen de paiement (bouton radio), déjà fait si l'argent est réservé */}
            {!['liberer', 'litige'].includes(mode) && (
                <>
                    <Text style={styles.sectionTitre}>Moyen de paiement</Text>
                    <View style={styles.carte}>
                        {MOYENS.map((m, index) => {
                            const actif = moyen === m.key;
                            const Icone = m.famille === 'feather' ? Feather : FontAwesome;
                            return (
                                <TouchableOpacity
                                    key={m.key}
                                    style={[styles.moyen, index > 0 && styles.moyenBordure]}
                                    onPress={() => choisirMoyen(m.key)}
                                    activeOpacity={0.85}
                                >
                                    <Icone name={m.icone} size={20} color={colors.texte} />
                                    <Text style={styles.moyenTexte}>{m.label}</Text>
                                    <View style={[styles.radio, actif && styles.radioActif]}>
                                        {actif && <View style={styles.radioPoint} />}
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </>
            )}

            <Bouton
                titre={textes.bouton}
                icone={mode === 'reserver' ? 'lock' : 'check-circle'}
                onPress={payer}
                chargement={enCours}
                desactive={inactif}
                style={styles.bouton}
            />

            {/* Pas content du travail : l'argent reste bloqué */}
            {mode === 'liberer' && (
                <Bouton
                    titre="Signaler un problème"
                    variante="secondaire"
                    icone="alert-triangle"
                    onPress={() => nav.ouvrir('litige', { missionId }, { remplacer: true })}
                    style={styles.probleme}
                />
            )}

            {/* Honnêteté : pas encore de vraie transaction bancaire */}
            <View style={styles.securite}>
                <Feather name="shield" size={14} color={colors.texteDiscret} />
                <Text style={styles.securiteTexte}>{"Paiement simulé : aucun argent réel n'est débité (Stripe prévu)"}</Text>
            </View>
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    probleme: { marginTop: 12 },
    sectionTitre: { ...TYPO.h2, color: colors.texte, marginTop: 24, marginBottom: 12 },
    carte: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 4,
    },
    ligne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 10 },
    ligneLabel: { ...TYPO.texte, flex: 1, color: colors.texteSecondaire },
    ligneMontant: { ...TYPO.texte, color: colors.texte },
    total: { fontFamily: FONTS.bold, fontSize: 16, color: colors.texte },
    separateur: { height: 1, backgroundColor: colors.bordure, marginVertical: 4 },
    // Encadré d'explication
    info: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 16,
        padding: 12,
        borderRadius: 12,
        backgroundColor: colors.terracottaPale,
    },
    infoTexte: { ...TYPO.texte, flex: 1, lineHeight: 20, color: colors.texte },
    // Moyens de paiement
    moyen: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
    moyenBordure: { borderTopWidth: 1, borderTopColor: colors.bordure },
    moyenTexte: { ...TYPO.texte, flex: 1, color: colors.texte },
    radio: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: colors.bordure,
        alignItems: 'center',
        justifyContent: 'center',
    },
    radioActif: { borderColor: JOUR.terracotta },
    radioPoint: { width: 10, height: 10, borderRadius: 5, backgroundColor: JOUR.terracotta },
    bouton: { marginTop: 24 },
    securite: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 },
    securiteTexte: { ...TYPO.petit, color: colors.texteDiscret },
});
