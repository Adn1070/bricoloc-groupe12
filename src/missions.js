import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import * as Haptics from 'expo-haptics';
import { BRICOLEURS } from './data/bricoleurs';
import { DELAIS } from './data/config';
import { MISSIONS_INITIALES, candidatureDe, completerMission } from './data/missions';
import { calculerMontants, formaterPrix } from './utils/prix';
import { envoyerNotification } from './utils/notifications';
import { useUtilisateur } from './utilisateur';
import {
    accepterCandidatureApi,
    candidaterApi,
    chargerMissionsApi,
    envoyerPhotoApi,
    publierMissionApi,
    refuserCandidatureApi,
    synchroCandidaturesApi,
    versMissionApp,
} from './services/api';
import { journaliser } from './services/journal';

const MissionsContext = createContext(null);

// Toutes les 10 secondes (app ouverte), l'app redemande au serveur les nouvelles candidatures / réponses.
// iOS et Android mettent l'app en pause en arrière-plan : on revérifie donc aussi dès qu'elle revient à l'écran.
const INTERVALLE_SYNCHRO = 10 * 1000;

// Ordre des étapes : sert à garder l'étape locale si elle est plus avancée que celle du serveur
// (rendez-vous, paiement… sont encore simulés dans le téléphone)
const ORDRE_ETAPES = ['publiee', 'acceptee', 'rdv_fixe', 'en_cours', 'attente_paiement', 'terminee'];

// Mélange la version locale d'une mission (si elle existe) et celle du serveur
function fusionner(locale, serveur) {
    if (!locale) return serveur;
    const localePlusAvancee = ORDRE_ETAPES.indexOf(locale.etape) > ORDRE_ETAPES.indexOf(serveur.etape);
    return completerMission({
        ...serveur,
        id: locale.id, // même id qu'avant : les écrans ouverts restent valides
        photos: serveur.photos.length > 0 ? serveur.photos : locale.photos,
        photo: serveur.photo ?? locale.photo,
        etape: localePlusAvancee ? locale.etape : serveur.etape,
        rendezVous: locale.rendezVous,
        paiement: locale.paiement,
        avisClient: locale.avisClient,
        avisBricoleur: locale.avisBricoleur,
        bricoleurAccepte: serveur.bricoleurAccepte ?? locale.bricoleurAccepte,
    });
}

// Toutes les missions de l'app et les actions pour les faire avancer.
// Venant de l'API (base MySQL) : missions, photos, candidatures, acceptation / refus.
// Encore SIMULÉ en mémoire : rendez-vous, début / fin de mission, paiement, avis.
export function MissionsProvider({ children }) {
    const { utilisateur, jeton } = useUtilisateur();
    // Au départ : missions d'exemple, remplacées par celles du serveur dès qu'elles arrivent
    const [missions, setMissions] = useState(MISSIONS_INITIALES);
    // true pendant le chargement depuis le serveur (roue « tirer pour actualiser »)
    const [chargementMissions, setChargementMissions] = useState(false);

    // Copie des missions, lisible dans les minuteurs et après les appels au serveur
    const missionsRef = useRef(missions);
    useEffect(() => {
        missionsRef.current = missions;
    }, [missions]);

    // Candidatures déjà vues (pour notifier seulement les nouveautés). null = premier chargement
    const dejaVues = useRef(null);
    // Actions à lancer quand MA candidature est acceptée (ex. ouvrir la conversation), par id de mission en base
    const aLAcceptation = useRef({});

    // Prévient l'utilisateur des nouvelles candidatures reçues et des réponses à ses candidatures
    const notifierNouveautes = (depuisServeur) => {
        const vues = new Map();
        depuisServeur.forEach((m) => m.candidatures.forEach((c) => vues.set(c.idServeur, c.statut)));
        const avant = dejaVues.current;
        dejaVues.current = vues;
        if (!avant) return; // premier chargement : pas de notification pour l'historique

        depuisServeur.forEach((m) => {
            // Id de la mission dans le téléphone (une mission publiée ici garde son id local)
            const idLocal = missionsRef.current.find((x) => x.idServeur === m.idServeur)?.id ?? m.id;
            m.candidatures.forEach((c) => {
                const ancienStatut = avant.get(c.idServeur);
                // Client : nouvelle candidature sur ma mission
                if (m.auteurId === 'moi' && ancienStatut === undefined) {
                    console.log(`[API] Nouvelle candidature de ${c.bricoleur.nom} sur « ${m.titre} »`);
                    envoyerNotification(
                        'Nouvelle candidature',
                        `${c.bricoleur.nom} a candidaté à votre mission « ${m.titre} »`,
                        1,
                        { ecran: 'detail', missionId: idLocal, cle: `cand-${c.idServeur}-nouvelle` }
                    );
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                }
                // Bricoleur : ma candidature vient d'être acceptée ou refusée
                if (c.bricoleur.id === 'moi' && ancienStatut !== c.statut && c.statut !== 'en_attente') {
                    const acceptee = c.statut === 'acceptee';
                    envoyerNotification(
                        'Bricoloc',
                        acceptee
                            ? `Le client a accepté votre candidature pour la mission « ${m.titre} » !`
                            : `Votre candidature pour « ${m.titre} » n'a pas été retenue.`,
                        1,
                        { ecran: acceptee ? 'suivi' : 'detail', missionId: idLocal, cle: `cand-${c.idServeur}-${c.statut}` }
                    );
                    Haptics.notificationAsync(
                        acceptee ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning
                    );
                    if (acceptee) {
                        aLAcceptation.current[m.idServeur]?.(m);
                        delete aLAcceptation.current[m.idServeur];
                    }
                }
            });
        });
    };

    // Charge les missions de la base et remplace les exemples.
    // silencieux = true : rechargement automatique, sans la roue de chargement
    const rechargerMissions = useCallback(
        async (silencieux = false) => {
            if (!silencieux) setChargementMissions(true);
            try {
                const monId = utilisateur?.idServeur;
                // Missions ouvertes (accueil) + mes missions et mes candidatures (si connecté)
                const [ouvertes, miennes] = await Promise.all([
                    chargerMissionsApi(),
                    jeton
                        ? synchroCandidaturesApi(jeton).catch((e) => {
                              console.log('[API] Synchro des candidatures impossible :', e.message);
                              return [];
                          })
                        : [],
                ]);
                // Une mission présente dans les deux listes : la version « miennes » gagne (elle a les candidatures)
                const parId = new Map();
                [...ouvertes, ...miennes].forEach((m) => parId.set(Number(m.id), m));
                const depuisServeur = [...parId.values()].map((m) => completerMission(versMissionApp(m, monId)));
                notifierNouveautes(depuisServeur.filter((m) => m.candidatures.length > 0));

                setMissions((actuelles) => {
                    const localesParId = new Map(actuelles.filter((m) => m.idServeur).map((m) => [m.idServeur, m]));
                    const fusionnees = depuisServeur.map((s) => fusionner(localesParId.get(s.idServeur), s));
                    const idsServeur = new Set(depuisServeur.map((m) => m.idServeur));
                    // On garde les missions locales qui me concernent et que le serveur n'a pas renvoyées
                    const locales = actuelles.filter(
                        (m) =>
                            !idsServeur.has(m.idServeur) &&
                            (m.auteurId === 'moi' ||
                                m.bricoleurAccepte?.id === 'moi' ||
                                m.candidatures.some((c) => c.bricoleur.id === 'moi'))
                    );
                    return [...locales, ...fusionnees].sort(
                        (a, b) => new Date(b.datePublication) - new Date(a.datePublication)
                    );
                });
            } catch (e) {
                // Pas de réseau : on garde les missions déjà affichées
                console.log('Chargement des missions impossible :', e.message);
            } finally {
                if (!silencieux) setChargementMissions(false);
            }
        },
        [utilisateur?.idServeur, jeton]
    );

    // Premier chargement à l'ouverture de l'app, puis vérification régulière des candidatures
    // (chargement discret : la roue « tirer pour actualiser » sert seulement au geste de l'utilisateur)
    useEffect(() => {
        rechargerMissions(true);
        if (!jeton) return undefined;
        const minuteur = setInterval(() => rechargerMissions(true), INTERVALLE_SYNCHRO);
        // Retour de l'app au premier plan : vérification immédiate (notification sans attendre)
        const abonnement = AppState.addEventListener('change', (etat) => {
            if (etat === 'active') rechargerMissions(true);
        });
        return () => {
            clearInterval(minuteur);
            abonnement.remove();
        };
    }, [rechargerMissions, jeton]);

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
                    // Secours pour la démo : candidatures simulées
                    simulerCandidatures(mission);
                });
        } else {
            // Pas de jeton : l'utilisateur n'est pas connecté via l'API
            console.log('[API] Pas de jeton : mission gardée seulement dans le téléphone');
            Alert.alert('Mission non enregistrée sur le serveur', 'Reconnecte-toi pour publier sur le serveur.');
            simulerCandidatures(mission);
        }
        // Mission bien enregistrée : les vraies candidatures arrivent du serveur (synchro toutes les 20 s)
        return mission;
    };

    // Accepte une candidature : les autres sont refusées, la mission passe à "acceptee"
    const accepterLocalement = (missionId, candidatureId) => {
        modifier(missionId, (m) => {
            const candidatures = m.candidatures.map((c) => ({
                ...c,
                statut: c.id === candidatureId ? 'acceptee' : 'refusee',
            }));
            const acceptee = candidatures.find((c) => c.id === candidatureId);
            return { candidatures, bricoleurAccepte: acceptee?.bricoleur ?? null, etape: 'acceptee' };
        });
    };

    // Refuse une candidature (dans le téléphone)
    const refuserLocalement = (missionId, candidatureId) => {
        modifier(missionId, (m) => ({
            candidatures: m.candidatures.map((c) => (c.id === candidatureId ? { ...c, statut: 'refusee' } : c)),
        }));
    };

    // Retrouve une candidature dans une mission
    const trouverCandidature = (missionId, candidatureId) =>
        missionsRef.current.find((m) => m.id === missionId)?.candidatures.find((c) => c.id === candidatureId);

    // Accepte une candidature : affichée tout de suite, puis enregistrée sur le serveur.
    // Si le serveur refuse, on recharge la vraie situation et on prévient l'utilisateur.
    const accepterCandidature = (missionId, candidatureId) => {
        const candidature = trouverCandidature(missionId, candidatureId);
        accepterLocalement(missionId, candidatureId);
        if (candidature?.idServeur && jeton) {
            accepterCandidatureApi(candidature.idServeur, jeton)
                .then(() => console.log(`[API] Candidature ${candidature.idServeur} acceptée en base`))
                .catch((e) => {
                    Alert.alert("Acceptation non enregistrée", e.message);
                    rechargerMissions(true);
                });
        }
    };

    // Refuse une candidature (même principe)
    const refuserCandidature = (missionId, candidatureId) => {
        const candidature = trouverCandidature(missionId, candidatureId);
        refuserLocalement(missionId, candidatureId);
        if (candidature?.idServeur && jeton) {
            refuserCandidatureApi(candidature.idServeur, jeton)
                .then(() => console.log(`[API] Candidature ${candidature.idServeur} refusée en base`))
                .catch((e) => {
                    Alert.alert('Refus non enregistré', e.message);
                    rechargerMissions(true);
                });
        }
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

    // Candidature de l'utilisateur (bricoleur) à une mission.
    // Mission du serveur : la candidature est enregistrée en base, et le client répond depuis son téléphone.
    // Mission d'exemple (ou serveur injoignable) : SIMULATION, le client accepte après DELAIS.acceptationBricoleur.
    // onAcceptee(mission) : appelé à l'acceptation (ex. créer la conversation avec le client)
    const candidater = (missionId, { message, disponibilite, dateDisponible, tarif }, utilisateur, onAcceptee) => {
        const candidature = {
            id: `cand-moi-${Date.now()}`,
            bricoleur: { id: 'moi', nom: utilisateur?.nom ?? 'Moi', note: null, nbAvis: 0, distanceKm: null },
            message,
            disponibilite,
            dateDisponible,
            tarif,
            statut: 'en_attente',
            date: new Date().toISOString(),
        };
        ajouterCandidature(missionId, candidature);

        const mission = missionsRef.current.find((m) => m.id === missionId);
        if (mission?.idServeur && jeton) {
            aLAcceptation.current[mission.idServeur] = onAcceptee;
            candidaterApi(mission.idServeur, { message, dateDisponible, tarif }, jeton)
                .then((idServeur) => {
                    console.log(`[API] Candidature enregistrée en base (id ${idServeur})`);
                    rechargerMissions(true);
                })
                .catch((e) => {
                    // Refusée par le serveur : on retire la candidature affichée
                    delete aLAcceptation.current[mission.idServeur];
                    modifier(missionId, (m) => ({
                        candidatures: m.candidatures.filter((c) => c.id !== candidature.id),
                    }));
                    Alert.alert('Candidature non envoyée', e.message);
                });
            return;
        }

        setTimeout(() => {
            accepterLocalement(missionId, candidature.id);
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
