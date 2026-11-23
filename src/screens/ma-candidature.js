import { useMemo, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    ScrollView,
    Keyboard,
    TouchableWithoutFeedback,
    StyleSheet,
    Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Badge from '../components/badge';
import Bouton from '../components/bouton';
import Calendrier from '../components/calendrier';
import EnTete from '../components/en-tete';
import MiniCarteMission from '../components/mini-carte-mission';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { useUtilisateur } from '../utilisateur';
import { formaterDispo } from '../utils/dates';

const MAX_MESSAGE = 500;

// Formulaire de candidature du bricoleur (ou lecture seule si j'ai déjà candidaté)
export default function MaCandidatureScreen({ missionId, nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { trouverMission, candidater } = useMissions();
    const { utilisateur } = useUtilisateur();
    const mission = trouverMission(missionId);
    const existante = mission?.candidatures.find((c) => c.bricoleur.id === 'moi');

    // Champs pré-remplis avec la candidature existante, sinon vides
    const [message, setMessage] = useState(existante?.message ?? '');
    // Date et heure précises choisies dans le calendrier
    const [dateDispo, setDateDispo] = useState(null);
    const [tarif, setTarif] = useState(existante?.tarif ? String(existante.tarif) : '');
    const lectureSeule = Boolean(existante);
    if (!mission) return null;

    // Envoi : candidature ajoutée à la mission, puis écran de confirmation.
    // À l'acceptation (SIMULATION, voir missions.js), la conversation avec le client démarre.
    const envoyer = () => {
        const montant = Number(tarif.replace(',', '.'));
        candidater(
            mission.id,
            {
                message: message.trim(),
                disponibilite: formaterDispo(dateDispo),
                dateDisponible: dateDispo,
                tarif: montant > 0 ? montant : null,
            },
            utilisateur,
            (m) =>
                nav.recevoirMessage(
                    m.client?.nom,
                    m.titre,
                    'Bonjour ! Je vous ai accepté pour ma mission. Êtes-vous disponible demain à 14h ?'
                )
        );
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        nav.ouvrir('candidature-envoyee', { missionId: mission.id }, { remplacer: true });
    };

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
        >
            {/* Toucher en dehors des champs ferme le clavier */}
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false} disabled={Platform.OS === 'web'}>
                <View>
                    <EnTete titre="Ma candidature" onBack={nav.retour} />
                    <MiniCarteMission mission={mission} ligne={`${mission.prix} € proposés par ${mission.client?.nom}`} />

                    {/* Candidature déjà envoyée : son statut */}
                    {lectureSeule && (
                        <View style={styles.statut}>
                            <Text style={styles.label}>Statut</Text>
                            {existante.statut === 'en_attente' ? (
                                <Badge statut="en_candidature" texte="En attente de réponse" />
                            ) : (
                                <Badge statut={existante.statut} />
                            )}
                        </View>
                    )}

                    {/* Message au client */}
                    <Text style={styles.label}>Message au client (facultatif)</Text>
                    <TextInput
                        style={[styles.input, styles.inputLong]}
                        value={message}
                        onChangeText={setMessage}
                        placeholder="Bonjour ! Je suis disponible et expérimenté pour ce type de travaux…"
                        placeholderTextColor={colors.texteDiscret}
                        multiline
                        maxLength={MAX_MESSAGE}
                        editable={!lectureSeule}
                    />
                    <Text style={styles.compteur}>
                        {message.length}/{MAX_MESSAGE}
                    </Text>

                    {/* Disponibilité : jour et heure précis dans le calendrier (obligatoire) */}
                    <Text style={styles.label}>Ma disponibilité</Text>
                    {lectureSeule ? (
                        <View style={styles.resume}>
                            <Feather name="calendar" size={18} color={JOUR.terracotta} />
                            <Text style={styles.resumeTexte}>{existante.disponibilite}</Text>
                        </View>
                    ) : (
                        <>
                            <Calendrier valeur={dateDispo} onChange={setDateDispo} />
                            {dateDispo && (
                                <View style={[styles.resume, styles.resumeChoisi]}>
                                    <Feather name="check-circle" size={18} color={JOUR.terracotta} />
                                    <Text style={styles.resumeTexte}>Disponible {formaterDispo(dateDispo)}</Text>
                                </View>
                            )}
                        </>
                    )}

                    {/* Tarif proposé (facultatif) */}
                    <Text style={styles.label}>Mon tarif (facultatif)</Text>
                    <View style={[styles.input, styles.champLigne]}>
                        <Text style={styles.prefixe}>€</Text>
                        <TextInput
                            style={styles.champInterne}
                            value={tarif}
                            onChangeText={setTarif}
                            placeholder={String(mission.prix)}
                            placeholderTextColor={colors.texteDiscret}
                            keyboardType="decimal-pad"
                            returnKeyType="done"
                            onSubmitEditing={Keyboard.dismiss}
                            editable={!lectureSeule}
                        />
                    </View>
                    <Text style={styles.aide}>Le prix final est fixé par le client.</Text>

                    {!lectureSeule && (
                        <Bouton
                            titre="Envoyer ma candidature"
                            icone="send"
                            onPress={envoyer}
                            desactive={!dateDispo}
                            style={styles.bouton}
                        />
                    )}
                </View>
            </TouchableWithoutFeedback>
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    statut: { marginTop: 8 },
    label: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire, marginBottom: 8, marginTop: 16 },
    input: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 10,
        padding: 14,
        ...TYPO.texte,
        color: colors.texte,
    },
    inputLong: { minHeight: 120, textAlignVertical: 'top' },
    compteur: { ...TYPO.petit, color: colors.texteDiscret, textAlign: 'right', marginTop: 4 },
    // Résumé de la disponibilité choisie
    resume: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 10,
        padding: 14,
    },
    resumeChoisi: { marginTop: 12, backgroundColor: colors.terracottaPale, borderColor: JOUR.terracotta },
    resumeTexte: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texte, flex: 1 },
    // Tarif
    champLigne: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 0, minHeight: 50 },
    champInterne: { flex: 1, paddingVertical: 14, ...TYPO.texte, color: colors.texte },
    prefixe: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texteSecondaire },
    aide: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 6 },
    bouton: { marginTop: 24 },
});
