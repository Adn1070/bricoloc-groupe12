import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { BRICOLEURS } from './data/bricoleurs';
import { DELAIS } from './data/config';
import { MISSIONS_INITIALES, candidatureDe, completerMission } from './data/missions';
import { calculerMontants, formaterPrix } from './utils/prix';
import { envoyerNotification } from './utils/notifications';
import { useUtilisateur } from './utilisateur';
import { chargerMissionsApi, envoyerPhotoApi, publierMissionApi, versMissionApp } from './services/api';
import { journaliser } from './services/journal';

const MissionsContext = createContext(null);

// Toutes les missions de l'app (en mémoire) et les actions pour les faire avancer.
// Les missions des autres viennent de l'API (base MySQL) ; le reste du parcours
// (candidatures, rendez-vous, paiement, avis) est encore SIMULÉ en mémoire.
export function MissionsProvider({ children }) {
    const { utilisateur, jeton } = useUtilisateur();
    // Au départ : missions d'exemple, remplacées par celles du serveur dès qu'elles arrivent
    const [missions, setMissions] = useState(MISSIONS_INITIALES);
    // true pendant le chargement depuis le serveur (roue « tirer pour actualiser »)
    const [chargementMissions, setChargementMissions] = useState(false);

    // Charge les missions de la base et remplace les exemples.
    // On garde les missions créées dans l'app (les miennes) qui ne viennent pas encore du serveur.
    const rechargerMissions = useCallback(async () => {
        setChargementMissions(true);
        try {
            const liste = await chargerMissionsApi();
            const depuisServeur = liste.map((m) => completerMission(versMissionApp(m, utilisateur?.idServeur)));
            setMissions((actuelles) => {
                // Mes missions locales déjà envoyées au serveur : on garde la version locale
                // (elle contient les étapes simulées) et on évite le doublon
                const locales = actuelles.filter((m) => m.auteurId === 'moi' && !m.depuisApi);
                const idsLocaux = new Set(locales.map((m) => m.idServeur).filter(Boolean));
                const nouvelles = depuisServeur.filter((m) => !idsLocaux.has(m.idServeur));
                return [...locales, ...nouvelles].sort(
                    (a, b) => new Date(b.datePublication) - new Date(a.datePublication)
                );
            });
        } catch (e) {
            // Pas de réseau : on garde les missions déjà affichées
            console.log('Chargement des missions impossible :', e.message);
        } finally {
            setChargementMissions(false);
        }
    }, [utilisateur?.idServeur]);

    // Premier chargement à l'ouverture de l'app
    useEffect(() => {
        rechargerMissions();
    }, [rechargerMissions]);

    // Copie des missions, lisible dans les minuteurs des simulations
    const missionsRef = useRef(missions);
    useEffect(() => {
        missionsRef.current = missions;
    }, [missions]);

    // Modifie une mission puis recalcule son statut
    const modifier = (id, changement) => {
        setMissions((liste) =>
            liste.map((m) => (m.id === id ? completerMission({ ...m, ...changement(m) }) : m))
        );
    };

    // Ajoute une candidature à une mission
    const ajouterCandidature = (missionId, candidature) => {
        modifier(missionId, (m) => ({ candidatures: [...m.candidatures, candidature] }));
    };

    // SIMULATION : 3 bricoleurs d'exemple candidatent l'un après l'autre
    const simulerCandidatures = (mission) => {
        BRICOLEURS.forEach((bricoleur, index) => {
            setTimeout(() => {
                ajouterCandidature(mission.id, candidatureDe(bricoleur, mission.prix));
                envoyerNotification(
                    'Nouvelle candidature',
                    `${bricoleur.nom} a candidaté à votre mission « ${mission.titre} »`,
                    1,
                    { ecran: 'detail', missionId: mission.id }
                );
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }, DELAIS.candidature * 1000 * (index + 1));
        });
    };

    // Publie une nouvelle mission (en tête de liste) et renvoie la mission créée
    const publierMission = (donnees) => {
        const mission = completerMission({
            id: String(Date.now()),
            auteurId: 'moi',
            datePublication: new Date().toISOString(),
            ...donnees,
        });
        setMissions((liste) => [mission, ...liste]);

        // Envoi au serveur : la mission est enregistrée dans la base MySQL
        if (jeton) {
            publierMissionApi(mission, jeton)
                .then(async (idServeur) => {
                    // Visible dans le terminal Expo : preuve que la base a bien reçu la mission
                    console.log(`[API] Mission « ${mission.titre} » enregistrée en base (id ${idServeur})`);
                    modifier(mission.id, () => ({ idServeur }));

                    // Puis les photos, une par une (3 maximum)
                    for (const uri of (donnees.photos || []).slice(0, 3)) {
                        try {
                            const url = await envoyerPhotoApi(idServeur, uri, jeton);
                            console.log(`[API] Photo envoyée : ${url}`);
                        } catch (e) {
                            Alert.alert('Photo non envoyée', e.message);
                        }
                    }
                })
                .catch((e) => {
                    console.log('[API] Échec de la publication :', e.message);
                    journaliser('api', `Publication refusée : ${e.message}`, mission.titre);
                    Alert.alert('Mission non enregistrée sur le serveur', e.message);
                });
        } else {
            // Pas de jeton : l'utilisateur n'est pas connecté via l'API
            console.log('[API] Pas de jeton : mission gardée seulement dans le téléphone');
            Alert.alert('Mission non enregistrée sur le serveur', 'Reconnecte-toi pour publier sur le serveur.');
        }

        simulerCandidatures(mission);
        return mission;
    };

    // Accepte une candidature : les autres sont refusées, la mission passe à "acceptee"
    const accepterCandidature = (missionId, candidatureId) => {
        modifier(missionId, (m) => {
            const candidatures = m.candidatures.map((c) => ({
                ...c,
                statut: c.id === candidatureId ? 'acceptee' : 'refusee',
            }));
            const acceptee = candidatures.find((c) => c.id === candidatureId);
            return { candidatures, bricoleurAccepte: acceptee?.bricoleur ?? null, etape: 'acceptee' };
        });
    };

    // Refuse une candidature
    const refuserCandidature = (missionId, candidatureId) => {
        modifier(missionId, (m) => ({
            candidatures: m.candidatures.map((c) => (c.id === candidatureId ? { ...c, statut: 'refusee' } : c)),
        }));
    };

    // Fait passer une mission à une autre étape (avec des champs en plus si besoin)
    const changerEtape = (missionId, etape, extra = {}) => {
        modifier(missionId, () => ({ etape, ...extra }));
    };

    // Rendez-vous fixé par le client, puis SIMULATION du travail du bricoleur :
    // début de la mission, puis fin signalée (en attente de paiement)
    const fixerRendezVous = (missionId, texte) => {
        changerEtape(missionId, 'rdv_fixe', { rendezVous: texte });

        setTimeout(() => {
            changerEtape(missionId, 'en_cours');
            envoyerNotification('La mission a commencé', texte, 1);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }, DELAIS.debutMission * 1000);

        setTimeout(() => {
            changerEtape(missionId, 'attente_paiement');
            const mission = missionsRef.current.find((m) => m.id === missionId);
            const nom = mission?.bricoleurAccepte?.nom ?? 'Le bricoleur';
            envoyerNotification('Fin du travail', `${nom} a signalé la fin du travail`, 1);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }, (DELAIS.debutMission + DELAIS.finMission) * 1000);
    };

    // Paiement du client : montants calculés avec la commission, mission terminée
    const enregistrerPaiement = (missionId, moyen) => {
        modifier(missionId, (m) => ({
            paiement: { ...calculerMontants(m.prix), moyen, date: new Date().toISOString() },
            etape: 'terminee',
        }));
    };

    // Avis sur une mission : auteur 'client' (avisClient) ou 'bricoleur' (avisBricoleur)
    const laisserAvis = (missionId, avis, auteur = 'client') => {
        const avecDate = { ...avis, date: new Date().toISOString() };
        modifier(missionId, () => (auteur === 'client' ? { avisClient: avecDate } : { avisBricoleur: avecDate }));
    };

    // --- Parcours bricoleur ---

    // Candidature de l'utilisateur (bricoleur) à une mission, puis SIMULATION :
    // le client l'accepte après DELAIS.acceptationBricoleur.
    // onAcceptee(mission) : appelé à l'acceptation (ex. créer la conversation avec le client)
    const candidater = (missionId, { message, disponibilite, tarif }, utilisateur, onAcceptee) => {
        const candidature = {
            id: `cand-moi-${Date.now()}`,
            bricoleur: { id: 'moi', nom: utilisateur?.nom ?? 'Moi', note: null, nbAvis: 0, distanceKm: null },
            message,
            disponibilite,
            tarif,
            statut: 'en_attente',
            date: new Date().toISOString(),
        };
        ajouterCandidature(missionId, candidature);

        setTimeout(() => {
            accepterCandidature(missionId, candidature.id);
            const mission = missionsRef.current.find((m) => m.id === missionId);
            envoyerNotification(
                'Bricoloc',
                `Le client a accepté votre candidature pour la mission « ${mission?.titre} » !`,
                1,
                { ecran: 'suivi', missionId }
            );
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            if (mission) onAcceptee?.(mission);
        }, DELAIS.acceptationBricoleur * 1000);
    };

    // Le bricoleur signale la fin du travail, puis SIMULATION :
    // le client valide et paie (DELAIS.paiementClient), puis laisse un avis (DELAIS.avisClient)
    const signalerFinTravail = (missionId) => {
        changerEtape(missionId, 'attente_paiement');

        setTimeout(() => {
            enregistrerPaiement(missionId, 'carte');
            const mission = missionsRef.current.find((m) => m.id === missionId);
            const { net } = calculerMontants(mission?.prix ?? 0);
            envoyerNotification(
                'Paiement reçu',
                `${formaterPrix(net)} ont été versés pour « ${mission?.titre} ».`,
                1,
                { ecran: 'paiement-recu', missionId }
            );
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }, DELAIS.paiementClient * 1000);

        setTimeout(() => {
            laisserAvis(
                missionId,
                { note: 5, commentaire: 'Parfait ! Ponctuel, efficace et très sympa. Je recommande !' },
                'client'
            );
            const mission = missionsRef.current.find((m) => m.id === missionId);
            envoyerNotification('Nouvel avis', `Le client a laissé un avis sur « ${mission?.titre} ».`, 1, {
                ecran: 'avis-client',
                missionId,
            });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }, (DELAIS.paiementClient + DELAIS.avisClient) * 1000);
    };

    const valeur = {
        missions,
        chargementMissions,
        rechargerMissions,
        trouverMission: (id) => missions.find((m) => m.id === id),
        publierMission,
        ajouterCandidature,
        accepterCandidature,
        refuserCandidature,
        changerEtape,
        fixerRendezVous,
        enregistrerPaiement,
        laisserAvis,
        candidater,
        signalerFinTravail,
    };

    return <MissionsContext.Provider value={valeur}>{children}</MissionsContext.Provider>;
}

export function useMissions() {
    return useContext(MissionsContext);
}
