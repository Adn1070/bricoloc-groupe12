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
import { PRIX_MAX } from '../data/config';
import { formaterDispo } from '../utils/dates';
import Introuvable from '../components/introuvable';

const MAX_MESSAGE = 500;

// Formulaire de candidature du bricoleur (ou lecture seule si j'ai déjà candidaté)
export default function MaCandidatureScreen({ missionId, nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { trouverMission, candidater } = useMissions();
    const mission = trouverMission(missionId);
    const existante = mission?.candidatures.find((c) => c.bricoleur.id === 'moi');

    // Champs pré-remplis avec la candidature existante, sinon vides
    const [message, setMessage] = useState(existante?.message ?? '');
    // Date et heure précises choisies dans le calendrier
    const [dateDispo, setDateDispo] = useState(null);
    const [tarif, setTarif] = useState(existante?.tarif ? String(existante.tarif) : '');
    const montant = Number(tarif.replace(',', '.'));
    const tarifTropEleve = montant > PRIX_MAX;
    const lectureSeule = Boolean(existante);
    if (!mission) return <Introuvable onBack={nav.retour} />;

    // Envoi : candidature enregistrée en base, puis écran de confirmation.
    // Quand le client accepte, le bricoleur reçoit une notification et le vrai chat s'ouvre entre eux.
    const envoyer = () => {
        const ok = candidater(
            mission.id,
            {
                message: message.trim(),
                disponibilite: formaterDispo(dateDispo),
                dateDisponible: dateDispo,
                tarif: montant > 0 ? montant : null,
            }
        );
        if (!ok) return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        nav.ouvrir('candidature-envoyee', { missionId: mission.id }, { remplacer: true });
    };

    return (
        <ScrollView
            style={styles.container}
            automaticallyAdjustKeyboardInsets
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
                    <View style={[styles.input, styles.champLigne, tarifTropEleve && styles.inputErreur]}>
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
                    {tarifTropEleve ? (
                        <Text style={styles.erreur}>Le tarif ne peut pas dépasser {PRIX_MAX.toLocaleString('fr-BE')} €.</Text>
                    ) : (
                        <Text style={styles.aide}>Si le client t’accepte, ce tarif devient le prix de la mission.</Text>
                    )}

                    {!lectureSeule && (
                        <Bouton
                            titre="Envoyer ma candidature"
                            icone="send"
                            onPress={envoyer}
                            desactive={!dateDispo || tarifTropEleve}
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
    inputErreur: { borderColor: JOUR.rouge },
    erreur: { ...TYPO.petit, color: JOUR.rouge, marginTop: 6 },
    bouton: { marginTop: 24 },
});
