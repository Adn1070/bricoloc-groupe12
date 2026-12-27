import { useMemo, useState } from 'react';
import { Alert, View, Text, ScrollView, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from '../components/bouton';
import Calendrier from '../components/calendrier';
import CarteLitige from '../components/carte-litige';
import EnTete from '../components/en-tete';
import MiniCarteMission from '../components/mini-carte-mission';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { JOURS_LIBERATION } from '../data/config';
import { litigeOuvert, paiementReserve } from '../data/missions';
import { formaterDispo } from '../utils/dates';
import Introuvable from '../components/introuvable';

// Les 6 étapes de la frise, dans l'ordre
const ETAPES = [
    { key: 'acceptee', label: 'Bricoleur accepté' },
    { key: 'rdv_fixe', label: 'Rendez-vous fixé' },
    { key: 'paiement_reserve', label: 'Paiement réservé' },
    { key: 'en_cours', label: 'Mission en cours' },
    { key: 'attente_paiement', label: 'Travail terminé, à confirmer' },
    { key: 'terminee', label: 'Mission terminée' },
];

// Libellés adaptés côté bricoleur (le client, lui, doit confirmer)
const LIBELLES_BRICOLEUR = { attente_paiement: 'En attente de confirmation' };

// Titre de l'écran selon l'étape
const TITRES = {
    acceptee: 'Mission acceptée',
    rdv_fixe: 'Rendez-vous fixé',
    en_cours: 'Mission en cours',
    attente_paiement: 'Travail à confirmer',
    terminee: 'Mission terminée',
    annulee: 'Mission annulée',
};

// Suivi d'une mission acceptée, côté client ou côté bricoleur
export default function SuiviMissionScreen({ missionId, nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { trouverMission, fixerRendezVous, commencerMission, signalerFinTravail, annulerMission } = useMissions();
    const mission = trouverMission(missionId);
    // Rendez-vous proposé au client : par défaut, la disponibilité donnée par le bricoleur accepté
    const dispoBricoleur = mission?.candidatures.find((c) => c.statut === 'acceptee')?.dateDisponible ?? null;
    const [dateRdv, setDateRdv] = useState(dispoBricoleur && dispoBricoleur > new Date() ? dispoBricoleur : null);
    const [envoi, setEnvoi] = useState(false);
    // Calendrier ouvert pour changer un rendez-vous déjà fixé
    const [changerRdv, setChangerRdv] = useState(false);
    if (!mission) return <Introuvable onBack={nav.retour} />;

    // Côté client : on voit le bricoleur ; côté bricoleur : on voit le client
    // (le client garde ses actions même si son compte « les deux » est en mode bricoleur)
    const estMaMission = mission.auteurId === 'moi';
    const modeClient = estMaMission;
    const modeBricoleur = !estMaMission && mission.bricoleurAccepte?.id === 'moi';
    const autrePersonne = estMaMission ? mission.bricoleurAccepte?.nom : mission.client?.nom;
    const autreIdServeur = estMaMission ? mission.bricoleurAccepte?.idServeur : mission.client?.idServeur;
    // Libellé d'une étape (adapté côté bricoleur)
    const libelle = (cle, defaut) => (modeBricoleur && LIBELLES_BRICOLEUR[cle]) || defaut;

    // Argent du client bloqué : le travail peut commencer
    const reserve = paiementReserve(mission);
    // Problème signalé : l'argent reste bloqué jusqu'à la décision de l'équipe
    const litige = litigeOuvert(mission);
    const titre = litige ? 'Problème signalé' : mission.litige?.statut === 'rembourse' ? 'Mission remboursée' : TITRES[mission.etape];
    // Position de la mission dans la frise (terminée = tout est fait)
    const etapeFrise = mission.etape === 'rdv_fixe' && reserve ? 'paiement_reserve' : mission.etape;
    // (mission commencée avant l'ajout de la réservation : pas d'étape « Paiement réservé »)
    const sansReservation = !mission.paiement && ['en_cours', 'attente_paiement'].includes(mission.etape);
    const etapes = sansReservation ? ETAPES.filter((e) => e.key !== 'paiement_reserve') : ETAPES;
    const indexActuel = etapes.findIndex((e) => e.key === etapeFrise);
    const etatEtape = (index) => {
        if (index <= indexActuel) return 'faite';
        if (index === indexActuel + 1) return 'actuelle';
        return 'future';
    };

    // Chaque action est enregistrée sur le serveur (suivi.php) ; le bouton tourne pendant l'envoi
    const agir = async (action) => {
        setEnvoi(true);
        const ok = await action();
        setEnvoi(false);
        if (ok) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return ok;
    };

    // Client ou bricoleur : confirme le rendez-vous convenu (choisi dans le calendrier)
    const confirmerRendezVous = async () => {
        if (await agir(() => fixerRendezVous(mission.id, dateRdv))) setChangerRdv(false);
    };
    const choixRdvVisible = (modeClient || modeBricoleur) && (mission.etape === 'acceptee' || (mission.etape === 'rdv_fixe' && changerRdv));

    // Date à laquelle le paiement réservé part tout seul si le client ne répond pas
    const dateLiberation = mission.dateFinTravail
        ? new Date(new Date(mission.dateFinTravail).getTime() + JOURS_LIBERATION * 86400000)
        : null;
    const liberation = dateLiberation ? ` Sans réponse, le paiement sera versé automatiquement ${formaterDispo(dateLiberation)}.` : '';

    // Ce qu'il reste à faire, expliqué à chacun (pour savoir comment avancer)
    const AIDE = {
        client: {
            acceptee: `Mets-toi d'accord avec ${autrePersonne ?? 'le bricoleur'} dans le chat, puis fixe le rendez-vous ci-dessous.`,
            rdv_fixe: reserve
                ? 'Ton paiement est réservé. Le jour du rendez-vous, le bricoleur démarrera la mission depuis son app.'
                : "Réserve le paiement : l'argent est bloqué, puis versé seulement quand tu confirmes le travail. Sans ça, le bricoleur ne peut pas commencer.",
            en_cours: "Le bricoleur travaille. Quand il aura fini, il le signalera et tu pourras vérifier et confirmer.",
            attente_paiement: reserve
                ? `Vérifie le travail, puis confirme pour payer le bricoleur.${liberation}`
                : 'Le travail est terminé : vérifie-le, puis valide et paie.',
        },
        bricoleur: {
            acceptee: `Mets-toi d'accord avec ${autrePersonne ?? 'le client'} dans le chat, puis l'un de vous deux fixe le rendez-vous.`,
            rdv_fixe: reserve
                ? 'Le paiement est réservé, tu es sûr d’être payé. Le jour du rendez-vous, sur place, appuie sur « Démarrer la mission ».'
                : 'En attente du client : il doit réserver le paiement avant que tu puisses commencer.',
            en_cours: 'Quand le travail est fini, appuie sur « Signaler la fin du travail ».',
            attente_paiement: `Le client doit maintenant confirmer le travail. Tu seras prévenu du paiement.${reserve ? liberation : ''}`,
        },
    };
    const AIDE_LITIGE = {
        client: "L'équipe Brico Loc lit les deux versions et décide. L'argent reste bloqué en attendant. Si vous trouvez un accord, tu peux payer le bricoleur toi-même.",
        bricoleur: mission.litige?.reponse
            ? "Ta version est envoyée. L'équipe Brico Loc décide, et l'argent reste bloqué en attendant."
            : "Donne ta version : l'équipe Brico Loc la lira avant de décider. L'argent reste bloqué en attendant.",
    };
    const role = modeClient ? 'client' : modeBricoleur ? 'bricoleur' : null;
    const aide = role && (litige ? AIDE_LITIGE[role] : AIDE[role][mission.etape]);
    // Bricoleur : démarre la mission, puis signale la fin du travail
    const demarrer = () => agir(() => commencerMission(mission.id));
    const signalerFin = async () => {
        if (await agir(() => signalerFinTravail(mission.id))) nav.ouvrir('mission-realisee', { missionId: mission.id });
    };

    // Client : annule avant le début du travail (l'argent réservé lui est rendu)
    const annuler = () => {
        Alert.alert(
            'Annuler cette mission ?',
            `${autrePersonne ?? 'Le bricoleur'} sera prévenu${reserve ? " et l'argent réservé te sera rendu" : ''}. C'est définitif.`,
            [
                { text: 'Non', style: 'cancel' },
                { text: 'Oui, annuler', style: 'destructive', onPress: () => agir(() => annulerMission(mission.id)) },
            ]
        );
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
                <Text style={styles.titre}>{litige ? titre : libelle(mission.etape, titre ?? 'Mission')}</Text>
                {/* Mission finie ou annulée : le rendez-vous n'a plus d'intérêt */}
                {mission.rendezVous && !['annulee', 'terminee'].includes(mission.etape) && <Text style={styles.rdv}>{mission.rendezVous}</Text>}
            </View>

            {/* Rappel de la mission et de l'autre personne */}
            <MiniCarteMission mission={mission} ligne={autrePersonne ? `Avec ${autrePersonne}` : null} />

            {/* Mission annulée : ce qu'est devenu l'argent */}
            {mission.etape === 'annulee' && !mission.litige && (
                <Text style={styles.annulee}>
                    {modeClient ? 'Tu as annulé cette mission.' : 'Le client a annulé cette mission.'}
                    {modeClient && mission.paiement?.statut === 'rembourse' ? " L'argent réservé t'a été rendu." : ''}
                </Text>
            )}

            {/* Problème signalé : les deux versions et la décision */}
            {role && <CarteLitige mission={mission} modeClient={modeClient} />}

            {/* Frise verticale des étapes (cachée pendant un litige : tout est en pause) */}
            {mission.etape !== 'annulee' && !litige && <View style={styles.frise}>
                {etapes.map((etape, index) => {
                    const etat = etatEtape(index);
                    const derniere = index === etapes.length - 1;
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
                                {libelle(etape.key, etape.label)}
                            </Text>
                        </View>
                    );
                })}
            </View>}

            {/* Prochaine étape expliquée */}
            {aide && (
                <View style={styles.aide}>
                    <Feather name="info" size={16} color={JOUR.terracotta} />
                    <Text style={styles.aideTexte}>{aide}</Text>
                </View>
            )}

            <View style={styles.boutons}>
                {/* Rendez-vous : choisi par le client OU le bricoleur (prérempli avec la disponibilité du bricoleur) */}
                {choixRdvVisible && (
                    <>
                        <Text style={styles.consigne}>{"Jour et heure du rendez-vous"}</Text>
                        <Calendrier valeur={dateRdv} onChange={setDateRdv} />
                        <Bouton
                            titre="Confirmer le rendez-vous"
                            icone="calendar"
                            onPress={confirmerRendezVous}
                            desactive={!dateRdv}
                            chargement={envoi}
                        />
                    </>
                )}
                {(modeClient || modeBricoleur) && mission.etape === 'rdv_fixe' && !changerRdv && (
                    <Bouton titre="Changer le rendez-vous" variante="secondaire" icone="calendar" compact onPress={() => setChangerRdv(true)} />
                )}
                {/* Actions du client */}
                {modeClient && mission.etape === 'rdv_fixe' && !reserve && (
                    <Bouton titre="Réserver le paiement" icone="lock" onPress={() => nav.ouvrir('paiement', { missionId })} />
                )}
                {modeClient && mission.etape === 'attente_paiement' && !litige && (
                    <Bouton titre={reserve ? 'Confirmer le travail' : 'Valider et payer'} icone="check-circle" onPress={() => nav.ouvrir('paiement', { missionId })} />
                )}
                {modeClient && reserve && ['en_cours', 'attente_paiement'].includes(mission.etape) && (
                    <Bouton titre="Signaler un problème" variante="secondaire" icone="alert-triangle" onPress={() => nav.ouvrir('litige', { missionId })} />
                )}
                {modeClient && litige && (
                    <Bouton titre="Problème réglé, payer" variante="secondaire" icone="check-circle" onPress={() => nav.ouvrir('paiement', { missionId })} />
                )}
                {modeClient && mission.etape === 'terminee' && !mission.avisClient && (
                    <Bouton titre="Noter le bricoleur" icone="star" onPress={() => nav.ouvrir('evaluation', { missionId })} />
                )}
                {/* Actions du bricoleur */}
                {modeBricoleur && mission.etape === 'rdv_fixe' && reserve && (
                    <Bouton titre="Démarrer la mission" icone="play" onPress={demarrer} chargement={envoi} />
                )}
                {modeBricoleur && litige && !mission.litige.reponse && (
                    <Bouton titre="Donner ma version" icone="edit-3" onPress={() => nav.ouvrir('litige', { missionId })} />
                )}
                {modeBricoleur && mission.etape === 'en_cours' && !litige && (
                    <Bouton titre="Signaler la fin du travail" icone="check-circle" onPress={signalerFin} chargement={envoi} />
                )}
                {modeBricoleur && mission.etape === 'terminee' && (
                    <Bouton titre="Voir le paiement" onPress={() => nav.ouvrir('paiement-recu', { missionId })} />
                )}
                {modeBricoleur && mission.etape === 'terminee' && !mission.avisBricoleur && (
                    <Bouton titre="Noter le client" icone="star" variante="secondaire" onPress={() => nav.ouvrir('evaluation', { missionId })} />
                )}
                {/* Chat et profil de l'autre personne */}
                {(modeClient || modeBricoleur) && autrePersonne && (
                    <Bouton
                        titre={modeClient ? 'Contacter le bricoleur' : 'Contacter le client'}
                        variante="secondaire"
                        icone="message-circle"
                        onPress={() =>
                            nav.ouvrirChat(autrePersonne, mission.titre, {
                                missionIdServeur: mission.idServeur,
                                autreIdServeur: autreIdServeur,
                            })
                        }
                    />
                )}
                {(modeClient || modeBricoleur) && autreIdServeur && (
                    <Bouton
                        titre={modeClient ? 'Voir le profil du bricoleur' : 'Voir le profil du client'}
                        variante="secondaire"
                        icone="user"
                        onPress={() => nav.ouvrir('profil-public', { utilisateurId: autreIdServeur, nom: autrePersonne })}
                    />
                )}
                <Bouton titre="Voir les détails" variante="secondaire" onPress={() => nav.ouvrir('detail', { missionId })} />
                {modeClient && ['acceptee', 'rdv_fixe'].includes(mission.etape) && (
                    <Bouton titre="Annuler la mission" variante="secondaire" icone="x-circle" onPress={annuler} />
                )}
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
    consigne: { ...TYPO.texte, color: colors.texteSecondaire, textAlign: 'center', marginBottom: 4 },
    annulee: { ...TYPO.texte, color: colors.texteSecondaire, textAlign: 'center', marginTop: 20 },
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
    boutons: { gap: 12, marginTop: 16 },
    // Encadré « prochaine étape »
    aide: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 20,
        padding: 12,
        borderRadius: 12,
        backgroundColor: colors.terracottaPale,
    },
    aideTexte: { ...TYPO.texte, flex: 1, lineHeight: 20, color: colors.texte },
});
