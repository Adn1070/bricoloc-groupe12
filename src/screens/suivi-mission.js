import { useMemo } from 'react';
import { View, Text, ScrollView, Alert, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from '../components/bouton';
import EnTete from '../components/en-tete';
import MiniCarteMission from '../components/mini-carte-mission';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { useUtilisateur } from '../utilisateur';

// Les 5 étapes de la frise, dans l'ordre
const ETAPES = [
    { key: 'acceptee', label: 'Bricoleur accepté' },
    { key: 'rdv_fixe', label: 'Rendez-vous fixé' },
    { key: 'en_cours', label: 'Mission en cours' },
    { key: 'attente_paiement', label: 'En attente de paiement' },
    { key: 'terminee', label: 'Mission terminée' },
];

// Titre de l'écran selon l'étape
const TITRES = {
    acceptee: 'Mission acceptée',
    rdv_fixe: 'Rendez-vous fixé',
    en_cours: 'Mission en cours',
    attente_paiement: 'En attente de paiement',
    terminee: 'Mission terminée',
};

// Choix proposés pour le rendez-vous et le texte enregistré
const CRENEAUX = [
    { label: "Aujourd'hui", texte: "Rendez-vous fixé : aujourd'hui à 18h" },
    { label: 'Demain', texte: 'Rendez-vous fixé : demain à 14h' },
    { label: 'Cette semaine', texte: 'Rendez-vous fixé : jeudi à 10h' },
];

// Suivi d'une mission acceptée (client, et bricoleur plus tard)
export default function SuiviMissionScreen({ missionId, nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { trouverMission, fixerRendezVous } = useMissions();
    const { roleActif } = useUtilisateur();
    const mission = trouverMission(missionId);
    if (!mission) return null;

    // Côté client : on voit le bricoleur ; côté bricoleur : on voit le client
    const estMaMission = mission.auteurId === 'moi';
    const modeClient = estMaMission && roleActif === 'client';
    const autrePersonne = estMaMission ? mission.bricoleurAccepte?.nom : mission.client?.nom;

    // Position de la mission dans la frise (terminée = tout est fait)
    const indexActuel = ETAPES.findIndex((e) => e.key === mission.etape);
    const etatEtape = (index) => {
        if (index <= indexActuel) return 'faite';
        if (index === indexActuel + 1) return 'actuelle';
        return 'future';
    };

    // "Fixer le rendez-vous" : choix du créneau, puis SIMULATION de la suite (voir missions.js)
    const choisirRendezVous = () => {
        Alert.alert('Fixer le rendez-vous', 'Quand le bricoleur peut-il passer ?', [
            ...CRENEAUX.map((c) => ({
                text: c.label,
                onPress: () => {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    fixerRendezVous(mission.id, c.texte);
                },
            })),
            { text: 'Annuler', style: 'cancel' },
        ]);
    };

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
        >
            <EnTete titre="Suivi de mission" onBack={nav.retour} />

            {/* Icône et titre selon l'étape */}
            <View style={styles.haut}>
                <View style={styles.cercle}>
                    <Feather name="clipboard" size={30} color={JOUR.terracotta} />
                </View>
                <Text style={styles.titre}>{TITRES[mission.etape] ?? 'Mission'}</Text>
                {mission.rendezVous && <Text style={styles.rdv}>{mission.rendezVous}</Text>}
            </View>

            {/* Rappel de la mission et de l'autre personne */}
            <MiniCarteMission mission={mission} ligne={autrePersonne ? `Avec ${autrePersonne}` : null} />

            {/* Frise verticale des 5 étapes */}
            <View style={styles.frise}>
                {ETAPES.map((etape, index) => {
                    const etat = etatEtape(index);
                    const derniere = index === ETAPES.length - 1;
                    return (
                        <View key={etape.key} style={styles.etapeLigne}>
                            <View style={styles.colonne}>
                                <View
                                    style={[
                                        styles.rond,
                                        etat === 'faite' && styles.rondFait,
                                        etat === 'actuelle' && styles.rondActuel,
                                    ]}
                                >
                                    {etat === 'faite' && <Feather name="check" size={14} color={BLANC} />}
                                </View>
                                {!derniere && (
                                    <View style={[styles.trait, etat === 'faite' && index < indexActuel && styles.traitFait]} />
                                )}
                            </View>
                            <Text
                                style={[
                                    styles.etapeTexte,
                                    etat === 'future' && { color: colors.texteDiscret },
                                    etat === 'actuelle' && { fontFamily: FONTS.semi, color: colors.texte },
                                ]}
                            >
                                {etape.label}
                            </Text>
                        </View>
                    );
                })}
            </View>

            {/* Actions du client selon l'étape */}
            <View style={styles.boutons}>
                {modeClient && mission.etape === 'acceptee' && (
                    <Bouton titre="Fixer le rendez-vous" icone="calendar" onPress={choisirRendezVous} />
                )}
                {modeClient && mission.etape === 'attente_paiement' && (
                    <Bouton titre="Valider et payer" onPress={() => nav.ouvrir('paiement', { missionId })} />
                )}
                <Bouton titre="Voir les détails" variante="secondaire" onPress={() => nav.ouvrir('detail', { missionId })} />
            </View>
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    haut: { alignItems: 'center', marginBottom: 24 },
    cercle: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: colors.terracottaPale,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titre: { ...TYPO.h1, color: colors.texte, marginTop: 16, textAlign: 'center' },
    rdv: { ...TYPO.texte, color: colors.texteSecondaire, marginTop: 4, textAlign: 'center' },
    // Frise : un rond par étape, relié au suivant par un trait
    frise: { marginTop: 24, paddingLeft: 4 },
    etapeLigne: { flexDirection: 'row', gap: 12 },
    colonne: { alignItems: 'center', width: 24 },
    rond: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: colors.placeholder,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rondFait: { backgroundColor: JOUR.vert },
    rondActuel: { backgroundColor: JOUR.terracotta },
    trait: { width: 2, height: 28, backgroundColor: colors.bordure },
    traitFait: { backgroundColor: JOUR.vert },
    etapeTexte: { ...TYPO.texte, color: colors.texteSecondaire, paddingTop: 2 },
    boutons: { gap: 12, marginTop: 24 },
});
