import { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather, FontAwesome } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from '../components/bouton';
import EnTete from '../components/en-tete';
import MiniCarteMission from '../components/mini-carte-mission';
import { COMMISSION } from '../data/config';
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

// Paiement sécurisé de la mission par le client
export default function PaiementScreen({ missionId, nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { trouverMission, enregistrerPaiement } = useMissions();
    const [moyen, setMoyen] = useState('carte');
    const [enCours, setEnCours] = useState(false);
    const mission = trouverMission(missionId);
    if (!mission) return <Introuvable onBack={nav.retour} />;

    // Montants calculés avec la commission de la plateforme
    const { prix, commission, net } = calculerMontants(mission.prix);

    // Choix du moyen de paiement
    const choisirMoyen = (cle) => {
        Haptics.selectionAsync();
        setMoyen(cle);
    };

    // Paiement enregistré sur le serveur (suivi.php) : il calcule la commission de 15 % et termine la mission.
    // Pas de vraie transaction bancaire pour l'instant (Stripe en mode test prévu).
    const payer = async () => {
        setEnCours(true);
        const ok = await enregistrerPaiement(mission.id, moyen);
        setEnCours(false);
        if (!ok) return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        nav.ouvrir('mission-terminee', { missionId }, { remplacer: true });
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
            <EnTete titre="Paiement sécurisé" onBack={nav.retour} />

            <MiniCarteMission mission={mission} ligne={`Avec ${mission.bricoleurAccepte?.nom ?? 'le bricoleur'}`} />

            {/* Récapitulatif des montants */}
            <Text style={styles.sectionTitre}>Récapitulatif</Text>
            <View style={styles.carte}>
                {ligne('Prix de la mission', prix)}
                {ligne(`Commission plateforme (${Math.round(COMMISSION * 100)} %)`, commission, { negatif: true })}
                {ligne('Montant net pour le bricoleur', net)}
                <View style={styles.separateur} />
                {ligne('Total à payer', prix, { total: true })}
            </View>

            {/* Choix du moyen de paiement (bouton radio) */}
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

            <Bouton titre="Payer maintenant" icone="lock" onPress={payer} chargement={enCours} style={styles.bouton} />

            {/* Mention de sécurité */}
            <View style={styles.securite}>
                <Feather name="shield" size={14} color={colors.texteDiscret} />
                <Text style={styles.securiteTexte}>Paiement sécurisé par Stripe</Text>
            </View>
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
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
