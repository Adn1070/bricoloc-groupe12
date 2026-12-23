import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import * as Haptics from 'expo-haptics';
import { completerMission, litigeOuvert, paiementReserve } from './data/missions';
import { envoyerNotification } from './utils/notifications';
import { formaterDispo, versDateSql } from './utils/dates';
import { useUtilisateur } from './utilisateur';
import { lireFavoris, sauverFavoris } from './services/session';
import {
    accepterCandidatureApi,
    annulerMissionApi,
    candidaterApi,
    chargerMissionsApi,
    envoyerPhotoApi,
    envoyerPhotoLitigeApi,
    litigeApi,
    publierMissionApi,
    refuserCandidatureApi,
    suiviApi,
    synchroCandidaturesApi,
    versMissionApp,
} from './services/api';
import { journaliser } from './services/journal';

const MissionsContext = createContext(null);

// Toutes les 10 secondes (app ouverte), l'app redemande au serveur les nouvelles candidatures / réponses.
// iOS et Android mettent l'app en pause en arrière-plan : on revérifie donc aussi dès qu'elle revient à l'écran.
const INTERVALLE_SYNCHRO = 10 * 1000;

// Mélange la version locale d'une mission (si elle existe) et celle du serveur.
// Le serveur fait foi pour tout (étape, rendez-vous, paiement, avis) ; on garde seulement l'id local
// (les écrans ouverts restent valides) et les photos locales tant que le serveur n'a pas les siennes.
function fusionner(locale, serveur) {
    if (!locale) return serveur;
    return completerMission({
        ...serveur,
        id: locale.id,
        photos: serveur.photos.length > 0 ? serveur.photos : locale.photos,
        photo: serveur.photo ?? locale.photo,
    });
}

// Toutes les missions de l'app et les actions pour les faire avancer.
// Tout vient de l'API (base MySQL) : missions, photos, candidatures, rendez-vous, étapes, paiement, avis.
// Aucune donnée inventée : sans serveur, la liste est simplement vide.
export function MissionsProvider({ children }) {
    const { utilisateur, jeton, roleActif, exigerIdentite } = useUtilisateur();
    // Mode actif lisible dans la synchro (sans la relancer à chaque changement de mode)
    const roleActifRef = useRef(roleActif);
    useEffect(() => {
        roleActifRef.current = roleActif;
    }, [roleActif]);
    // Missions ouvertes déjà vues (pour prévenir le bricoleur des nouvelles). null = premier chargement
    const missionsVues = useRef(null);
    // Au départ : vide, puis les missions du serveur
    const [missions, setMissions] = useState([]);
    // true pendant le chargement depuis le serveur (roue « tirer pour actualiser »)
    const [chargementMissions, setChargementMissions] = useState(false);

    // Copie des missions, lisible dans les minuteurs et après les appels au serveur
    const missionsRef = useRef(missions);
    useEffect(() => {
        missionsRef.current = missions;
    }, [missions]);

    // Candidatures déjà vues (pour notifier seulement les nouveautés). null = premier chargement
    const dejaVues = useRef(null);

    // Missions en favori (cœur) : id en base, gardés dans le téléphone pour ce compte
    const [favoris, setFavoris] = useState([]);
    useEffect(() => {
        if (utilisateur?.idServeur) lireFavoris(utilisateur.idServeur).then(setFavoris);
    }, [utilisateur?.idServeur]);
    const estFavori = (mission) => favoris.includes(mission?.idServeur);
    const basculerFavori = (mission) => {
        if (!mission?.idServeur) return;
        const suivants = favoris.includes(mission.idServeur)
            ? favoris.filter((id) => id !== mission.idServeur)
            : [...favoris, mission.idServeur];
        setFavoris(suivants);
        sauverFavoris(utilisateur?.idServeur, suivants);
    };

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
                        `${c.bricoleur.nom} a candidaté à ta mission « ${m.titre} »`,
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
                            ? `Le client a accepté ta candidature pour la mission « ${m.titre} » !`
                            : `Ta candidature pour « ${m.titre} » n'a pas été retenue.`,
                        1,
                        { ecran: acceptee ? 'suivi' : 'detail', missionId: idLocal, cle: `cand-${c.idServeur}-${c.statut}` }
                    );
                    Haptics.notificationAsync(
                        acceptee ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning
                    );
                }
            });
        });
    };

    // Litige : prévient le bricoleur d'un problème signalé, le client de la réponse, et les deux de la décision
    const litigesVus = useRef(null);
    const notifierLitiges = (depuisServeur) => {
        const etat = (m) => (litigeOuvert(m) ? (m.litige.reponse ? 'reponse' : 'ouvert') : (m.litige?.statut ?? null));
        const avant = litigesVus.current;
        litigesVus.current = new Map(depuisServeur.map((m) => [m.idServeur, etat(m)]));
        if (!avant) return; // premier chargement : rien
        depuisServeur.forEach((m) => {
            const nouveau = etat(m);
            if (!nouveau || avant.get(m.idServeur) === nouveau) return;
            const estClient = m.auteurId === 'moi';
            // Pas de notification pour ce que je viens de faire moi-même
            if ((nouveau === 'ouvert' && estClient) || (nouveau === 'reponse' && !estClient)) return;
            const textes = {
                ouvert: ['Problème signalé', `Le client a signalé un problème sur « ${m.titre} » : donne ta version`],
                reponse: ['Réponse du bricoleur', `Le bricoleur a donné sa version pour « ${m.titre} »`],
                paye: ['Litige terminé', `« ${m.titre} » : le bricoleur est payé`],
                rembourse: ['Litige terminé', `« ${m.titre} » : le client est remboursé`],
            };
            const idLocal = missionsRef.current.find((x) => x.idServeur === m.idServeur)?.id ?? m.id;
            // Même clé que le push du serveur : pas de notification en double
            envoyerNotification(...textes[nouveau], 1, {
                ecran: 'suivi',
                missionId: idLocal,
                cle: `litige-${m.idServeur}-${nouveau}`,
            });
        });
    };

    // Mode bricoleur : prévient quand quelqu'un publie une nouvelle mission (pas les miennes)
    const notifierNouvellesMissions = (ouvertes) => {
        const avant = missionsVues.current;
        missionsVues.current = new Set(ouvertes.map((m) => m.idServeur));
        if (!avant || roleActifRef.current !== 'bricoleur') return; // premier chargement : rien
        ouvertes
            .filter((m) => !avant.has(m.idServeur) && m.auteurId !== 'moi')
            .forEach((m) => {
                const idLocal = missionsRef.current.find((x) => x.idServeur === m.idServeur)?.id ?? m.id;
                envoyerNotification(
                    'Nouvelle mission',
                    `${m.titre}${m.quartier ? ` · ${m.quartier}` : ''} — ${m.prix} €`,
                    1,
                    { ecran: 'detail', missionId: idLocal, missionIdServeur: m.idServeur, cle: `mission-${m.idServeur}` }
                );
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
                // (seulement si la synchro a répondu, sinon les litiges sembleraient nouveaux au retour du réseau)
                if (miennes.length > 0) notifierLitiges(depuisServeur);
                notifierNouvellesMissions(depuisServeur.filter((m) => m.etape === 'publiee'));

                setMissions((actuelles) => {
                    const localesParId = new Map(actuelles.filter((m) => m.idServeur).map((m) => [m.idServeur, m]));
                    const fusionnees = depuisServeur.map((s) => fusionner(localesParId.get(s.idServeur), s));
                    // On garde seulement ma mission en cours de publication (pas encore d'id serveur)
                    const locales = actuelles.filter((m) => !m.idServeur && m.auteurId === 'moi');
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
        // Premier chargement juste après l'affichage (pas pendant le rendu de l'écran)
        const premier = setTimeout(() => rechargerMissions(true), 0);
        if (!jeton) return () => clearTimeout(premier);
        const minuteur = setInterval(() => rechargerMissions(true), INTERVALLE_SYNCHRO);
        // Retour de l'app au premier plan : vérification immédiate (notification sans attendre)
        const abonnement = AppState.addEventListener('change', (etat) => {
            if (etat === 'active') rechargerMissions(true);
        });
        return () => {
            clearTimeout(premier);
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

    // Publie une mission sur le serveur. Renvoie la mission créée, ou null si le serveur a refusé
    // (dans ce cas un message d'erreur s'affiche et rien n'est gardé dans le téléphone).
    const publierMission = async (donnees) => {
        if (!exigerIdentite()) return null;
        if (!jeton) {
            Alert.alert('Mission non publiée', 'Reconnecte-toi pour publier une mission.');
            return null;
        }
        const mission = completerMission({
            id: String(Date.now()),
            auteurId: 'moi',
            datePublication: new Date().toISOString(),
            ...donnees,
        });
        let idServeur;
        try {
            idServeur = await publierMissionApi(mission, jeton);
        } catch (e) {
            journaliser('api', `Publication refusée : ${e.message}`, mission.titre);
            Alert.alert('Mission non publiée', e.message);
            return null;
        }
        // Visible dans le terminal Expo : preuve que la base a bien reçu la mission
        console.log(`[API] Mission « ${mission.titre} » enregistrée en base (id ${idServeur})`);
        const enregistree = { ...mission, idServeur };
        setMissions((liste) => [enregistree, ...liste]);

        // Puis les photos, une par une (3 maximum), sans bloquer l'écran
        (async () => {
            for (const uri of (donnees.photos || []).slice(0, 3)) {
                try {
                    const url = await envoyerPhotoApi(idServeur, uri, jeton);
                    console.log(`[API] Photo envoyée : ${url}`);
                } catch (e) {
                    Alert.alert('Photo non envoyée', e.message);
                }
            }
            rechargerMissions(true);
        })();
        return enregistree;
    };

    // Accepte une candidature : les autres sont refusées, la mission passe à "acceptee"
    const accepterLocalement = (missionId, candidatureId) => {
        modifier(missionId, (m) => {
            const candidatures = m.candidatures.map((c) => ({
                ...c,
                statut: c.id === candidatureId ? 'acceptee' : 'refusee',
            }));
            const acceptee = candidatures.find((c) => c.id === candidatureId);
            // Le tarif proposé par le bricoleur devient le prix convenu (comme sur le serveur)
            return {
                candidatures,
                bricoleurAccepte: acceptee?.bricoleur ?? null,
                etape: 'acceptee',
                prix: acceptee?.tarif ?? m.prix,
            };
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

    // Le client annule sa mission, tant que le travail n'a pas commencé.
    // Bricoleur déjà accepté : c'est suivi.php qui annule et qui rend l'argent réservé.
    // Renvoie true si c'est fait.
    const annulerMission = async (missionId) => {
        const mission = missionsRef.current.find((m) => m.id === missionId);
        if (!mission?.idServeur || !jeton) return false;
        try {
            if (mission.etape === 'publiee') await annulerMissionApi(mission.idServeur, jeton);
            else await suiviApi('annuler', mission.idServeur, {}, jeton);
            modifier(missionId, () => ({ etape: 'annulee' }));
            rechargerMissions(true);
            return true;
        } catch (e) {
            Alert.alert('Mission non annulée', e.message);
            return false;
        }
    };

    // Accepte une candidature : affichée tout de suite, puis enregistrée sur le serveur.
    // Si le serveur refuse, on recharge la vraie situation et on prévient l'utilisateur.
    const accepterCandidature = (missionId, candidatureId) => {
        if (!exigerIdentite()) return false;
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
        return true;
    };

    // Refuse une candidature (même principe)
    const refuserCandidature = (missionId, candidatureId) => {
        if (!exigerIdentite()) return;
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

    // Étapes après l'acceptation : envoyées au serveur (suivi.php), qui vérifie qui agit et dans quel ordre.
    // L'écran change tout de suite (optimiste), puis la synchro affiche ce que la base a vraiment enregistré.
    const actionSuivi = async (missionId, action, extra = {}, optimiste = null) => {
        if (!exigerIdentite()) return null;
        const mission = missionsRef.current.find((m) => m.id === missionId);
        if (!mission?.idServeur || !jeton) {
            Alert.alert('Action impossible', "Cette mission n'est pas enregistrée sur le serveur.");
            return null;
        }
        if (optimiste) modifier(missionId, () => optimiste);
        try {
            const reponse = await suiviApi(action, mission.idServeur, extra, jeton);
            console.log(`[API] Suivi « ${action} » enregistré (mission ${mission.idServeur})`);
            return reponse;
        } catch (e) {
            Alert.alert('Action non enregistrée', e.message);
            return null;
        } finally {
            rechargerMissions(true);
        }
    };

    // Client : fixe le rendez-vous (date précise)
    const fixerRendezVous = (missionId, date) =>
        actionSuivi(missionId, 'rdv', { date: versDateSql(date) }, {
            etape: 'rdv_fixe',
            rendezVous: `Rendez-vous ${formaterDispo(date)}`,
            dateRendezVous: date,
        });

    // Bricoleur : commence la mission
    const commencerMission = (missionId) => actionSuivi(missionId, 'commencer', {}, { etape: 'en_cours' });

    // Bricoleur : signale la fin du travail (le client doit ensuite confirmer)
    const signalerFinTravail = (missionId) =>
        actionSuivi(missionId, 'terminer', {}, { etape: 'attente_paiement' });

    // Paiement renvoyé par le serveur (montants et commission de 15 % calculés par lui)
    const versPaiement = ({ total, commission, net }, moyen, statut) => ({
        prix: total,
        commission,
        net,
        moyen,
        statut,
        date: new Date().toISOString(),
    });

    // Client, avant le travail : l'argent est bloqué, le bricoleur peut commencer
    const reserverPaiement = async (missionId, moyen) => {
        const reponse = await actionSuivi(missionId, 'reserver', { moyen });
        if (!reponse) return false;
        modifier(missionId, () => ({ paiement: versPaiement(reponse.paiement, moyen, 'reserve') }));
        return true;
    };

    // Client, après le travail : il confirme et l'argent réservé est versé au bricoleur.
    // (Mission commencée avant l'ajout de la réservation : paiement direct.)
    const libererPaiement = async (missionId, moyen) => {
        const mission = missionsRef.current.find((m) => m.id === missionId);
        const reserve = mission && (paiementReserve(mission) || litigeOuvert(mission));
        const reponse = await actionSuivi(missionId, reserve ? 'liberer' : 'payer', reserve ? {} : { moyen });
        if (!reponse) return false;
        modifier(missionId, (m) => ({
            etape: 'terminee',
            paiement: versPaiement(reponse.paiement, m.paiement?.moyen ?? moyen, 'paye'),
        }));
        return true;
    };

    // Appel à litige.php, puis rechargement. Renvoie true si le serveur a accepté.
    const actionLitige = async (missionId, action, extra) => {
        if (!exigerIdentite()) return false;
        const mission = missionsRef.current.find((m) => m.id === missionId);
        if (!mission?.idServeur || !jeton) return false;
        try {
            await litigeApi(action, mission.idServeur, extra, jeton);
            return true;
        } catch (e) {
            Alert.alert('Action non enregistrée', e.message);
            return false;
        } finally {
            rechargerMissions(true);
        }
    };

    // Client : signale un problème (l'argent reste bloqué), puis envoie la photo s'il y en a une
    const signalerProbleme = async (missionId, { motif, description, photo }) => {
        if (!(await actionLitige(missionId, 'signaler', { motif, description }))) return false;
        modifier(missionId, (m) => ({
            litige: { statut: 'ouvert', motif, description, photo, reponse: null, decision: null },
            paiement: m.paiement && { ...m.paiement, statut: 'litige' },
        }));
        if (photo) {
            const idServeur = missionsRef.current.find((m) => m.id === missionId)?.idServeur;
            try {
                await envoyerPhotoLitigeApi(idServeur, photo, jeton);
            } catch (e) {
                Alert.alert('Photo non envoyée', `Le problème est bien signalé, mais sans la photo. ${e.message}`);
            }
            rechargerMissions(true);
        }
        return true;
    };

    // Bricoleur : donne sa version (une seule fois)
    const repondreLitige = async (missionId, texte) => {
        if (!(await actionLitige(missionId, 'repondre', { texte }))) return false;
        modifier(missionId, (m) => ({ litige: m.litige && { ...m.litige, reponse: texte } }));
        return true;
    };

    // Avis sur l'autre personne : auteur 'client' (avisClient) ou 'bricoleur' (avisBricoleur)
    const laisserAvis = async (missionId, avis, auteur = 'client') => {
        const avecDate = { ...avis, date: new Date().toISOString() };
        const reponse = await actionSuivi(
            missionId,
            'avis',
            { note: avis.note, commentaire: avis.commentaire },
            auteur === 'client' ? { avisClient: avecDate } : { avisBricoleur: avecDate }
        );
        return Boolean(reponse);
    };

    // --- Parcours bricoleur ---

    // Candidature de l'utilisateur (bricoleur) : enregistrée en base, le client répond depuis son téléphone
    // (le bricoleur est prévenu par notification quand le client accepte ou refuse).
    const candidater = (missionId, { message, disponibilite, dateDisponible, tarif }) => {
        if (!exigerIdentite()) return false;
        const cible = missionsRef.current.find((m) => m.id === missionId);
        if (!cible?.idServeur || !jeton) {
            Alert.alert('Candidature impossible', "Cette mission n'est pas enregistrée sur le serveur.");
            return false;
        }
        const candidature = {
            id: `cand-moi-${Date.now()}`,
            bricoleur: { id: 'moi', idServeur: utilisateur?.idServeur, nom: utilisateur?.nom ?? 'Moi', note: null, nbAvis: 0, distanceKm: null },
            message,
            disponibilite,
            dateDisponible,
            tarif,
            statut: 'en_attente',
            date: new Date().toISOString(),
        };
        ajouterCandidature(missionId, candidature);

        candidaterApi(cible.idServeur, { message, dateDisponible, tarif }, jeton)
            .then((idServeur) => {
                console.log(`[API] Candidature enregistrée en base (id ${idServeur})`);
                rechargerMissions(true);
            })
            .catch((e) => {
                // Refusée par le serveur : on retire la candidature affichée
                modifier(missionId, (m) => ({
                    candidatures: m.candidatures.filter((c) => c.id !== candidature.id),
                }));
                Alert.alert('Candidature non envoyée', e.message);
            });
        return true;
    };

    const valeur = {
        missions,
        chargementMissions,
        rechargerMissions,
        trouverMission: (id) => missions.find((m) => m.id === id),
        publierMission,
        annulerMission,
        estFavori,
        basculerFavori,
        ajouterCandidature,
        accepterCandidature,
        refuserCandidature,
        fixerRendezVous,
        commencerMission,
        reserverPaiement,
        libererPaiement,
        signalerProbleme,
        repondreLitige,
        laisserAvis,
        candidater,
        signalerFinTravail,
    };

    return <MissionsContext.Provider value={valeur}>{children}</MissionsContext.Provider>;
}

export function useMissions() {
    return useContext(MissionsContext);
}
