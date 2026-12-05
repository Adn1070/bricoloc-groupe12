import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, View, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import HomeScreen from '../app/home';
import MissionDetail from '../screens/mission-detail';
import PublierScreen from '../screens/publier';
import MissionPublieeScreen from '../screens/mission-publiee';
import BricoleurAccepteScreen from '../screens/bricoleur-accepte';
import SuiviMissionScreen from '../screens/suivi-mission';
import PaiementScreen from '../screens/paiement';
import MissionTermineeScreen from '../screens/mission-terminee';
import EvaluationScreen from '../screens/evaluation';
import MaCandidatureScreen from '../screens/ma-candidature';
import CandidatureEnvoyeeScreen from '../screens/candidature-envoyee';
import MissionRealiseeScreen from '../screens/mission-realisee';
import PaiementRecuScreen from '../screens/paiement-recu';
import AvisClientScreen from '../screens/avis-client';
import EvaluationsScreen from '../screens/evaluations';
import PaiementsScreen from '../screens/paiements';
import MonCompteScreen from '../screens/mon-compte';
import MessagesScreen from '../screens/messages';
import ChatScreen from '../screens/chat';
import ProfilScreen from '../screens/profil';
import MesMissionsScreen from '../screens/mes-missions';
import BottomNav from './bottom-nav';
import BoutonAjouter from './bouton-ajouter';
import { CONVERSATIONS_INITIALES } from '../data/conversations';
import { useTheme } from '../theme';
import { useUtilisateur } from '../utilisateur';
import { useMissions } from '../missions';
import { definirEcranJournal } from '../services/journal';
import {
    enregistrerJetonPushApi,
    envoyerMessageApi,
    envoyerPhotoChatApi,
    marquerLuApi,
    synchroMessagesApi,
} from '../services/api';
import {
    activerNotifications,
    demanderPermissionNotifications,
    obtenirJetonPush,
    notificationsSontActives,
    envoyerNotification,
} from '../utils/notifications';

// Réponses possibles pour la simulation (démo)
const REPONSES_AUTO = ['Parfait, merci !', "D'accord, on fait comme ça.", 'Tu peux passer demain ?'];
const REPONSE_PHOTO = 'Merci pour la photo, je vois mieux le travail !';

// Heure actuelle au format "HH:MM"
function heureActuelle() {
    const maintenant = new Date();
    const h = String(maintenant.getHours()).padStart(2, '0');
    const m = String(maintenant.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
}

export default function MainApp() {
    const { colors } = useTheme();
    // Rôle actif : seul le mode client peut publier une mission
    const { roleActif, jeton, utilisateur } = useUtilisateur();
    // Id en base de l'utilisateur connecté (pour savoir quels messages sont « les miens »)
    const monId = utilisateur?.idServeur;
    const estClient = roleActif === 'client';
    const styles = useMemo(() => creerStyles(colors), [colors]);
    // Missions partagées (contexte), voir src/missions.js
    const { missions, publierMission } = useMissions();
    const [tab, setTab] = useState('missions');
    const [conversations, setConversations] = useState(CONVERSATIONS_INITIALES);
    const [notificationsOn, setNotificationsOn] = useState(notificationsSontActives);

    // Navigation par états avec une petite pile d'écrans :
    // chaque onglet affiche son écran de base, et on empile par-dessus les écrans
    // ouverts (détail, publier, suivi, paiement…). Le haut de la pile est affiché.
    // ouvrir(nom, params) empile, retour() dépile, retourAccueil() revient à l'accueil.
    // Changer d'onglet vide la pile.
    const [pile, setPile] = useState([]);
    const ecran = pile[pile.length - 1] ?? null;
    // Le journal des bugs note l'écran affiché au moment du problème
    useEffect(() => {
        definirEcranJournal(ecran?.nom ?? ecran?.ecran ?? tab);
    }, [ecran, tab]);

    // Empile un écran ({ remplacer: true } remplace l'écran du haut, ex. après publication)
    const ouvrir = (nom, params = {}, { remplacer = false } = {}) => {
        setPile((p) => [...(remplacer ? p.slice(0, -1) : p), { nom, params }]);
    };
    const retour = () => setPile((p) => p.slice(0, -1));
    const retourAccueil = () => {
        setPile([]);
        setTab('missions');
    };

    // Demande la permission de notifier à l'ouverture de l'app principale,
    // puis envoie le jeton push du téléphone au serveur (notifications même app fermée)
    useEffect(() => {
        demanderPermissionNotifications().then(async () => {
            const jetonPush = await obtenirJetonPush();
            if (!jetonPush || !jeton) return;
            enregistrerJetonPushApi(jetonPush, jeton)
                .then(() => console.log('[Push] Jeton push enregistré sur le serveur'))
                .catch((e) => console.log('[Push] Enregistrement du jeton impossible :', e.message));
        });
    }, [jeton]);

    // Missions lues au moment où on touche une notification (sans relancer l'abonnement)
    const missionsRef = useRef(missions);
    useEffect(() => {
        missionsRef.current = missions;
    }, [missions]);

    // Toucher une notification ouvre l'écran concerné (data { ecran, missionId }),
    // par-dessus l'onglet Mes missions
    useEffect(() => {
        const abonnement = Notifications.addNotificationResponseReceivedListener((reponse) => {
            const { ecran: nom, missionId, missionIdServeur } = reponse.notification.request.content.data ?? {};
            if (!nom) return;
            // Nouveau message : on ouvre directement la conversation de la mission
            if (nom === 'chat' && missionIdServeur) {
                setTab('messages');
                setPile([{ nom: 'chat', params: { conversationId: `api-m${missionIdServeur}` } }]);
                return;
            }
            // Push du serveur : il ne connaît que l'id en base → on retrouve la mission du téléphone
            const id = missionIdServeur
                ? (missionsRef.current.find((m) => m.idServeur === Number(missionIdServeur))?.id ??
                  `api-${missionIdServeur}`)
                : missionId;
            setTab('mes-missions');
            setPile([{ nom, params: { missionId: id } }]);
        });
        return () => abonnement.remove();
    }, []);

    // Interrupteur "Notifications" du profil
    const changerNotifications = (actif) => {
        setNotificationsOn(actif);
        activerNotifications(actif);
    };

    // Conversation affichée (haut de la pile), et sa copie lisible dans le minuteur de la simulation
    const conversationOuverteId = ecran?.nom === 'chat' ? ecran.params.conversationId : null;
    const conversationOuverteRef = useRef(null);
    useEffect(() => {
        conversationOuverteRef.current = conversationOuverteId;
    }, [conversationOuverteId]);

    // --- Chat réel (messages.php) : une conversation par mission avec un bricoleur accepté ---
    // null = pas encore chargé : on affiche alors les conversations de démonstration
    const [conversationsApi, setConversationsApi] = useState(null);
    // Messages déjà vus (pour notifier seulement les nouveaux). null = premier chargement
    const messagesVus = useRef(null);

    const synchroniserMessages = useCallback(async () => {
        if (!jeton) return;
        try {
            const liste = await synchroMessagesApi(jeton, monId);
            const ouverte = conversationOuverteRef.current;
            const vus = messagesVus.current;
            // Nouveau message reçu dans une conversation fermée : notification
            if (vus) {
                liste.forEach((c) =>
                    c.messages.forEach((m) => {
                        if (m.de === 'autre' && !vus.has(m.idServeur) && c.id !== ouverte) {
                            envoyerNotification(c.nom, m.image ? '📷 Photo' : m.texte, 1, {
                                ecran: 'chat',
                                missionIdServeur: c.missionIdServeur,
                                cle: `msg-${m.idServeur}`,
                            });
                        }
                    })
                );
            }
            messagesVus.current = new Set(liste.flatMap((c) => c.messages.map((m) => m.idServeur)));
            // La conversation ouverte est lue au fur et à mesure
            const lue = liste.find((c) => c.id === ouverte);
            if (lue?.nonLus) marquerLuApi(lue.missionIdServeur, jeton).catch(() => {});
            setConversationsApi(liste.map((c) => (c.id === ouverte ? { ...c, nonLus: 0 } : c)));
        } catch (e) {
            console.log('[API] Synchro du chat impossible :', e.message);
        }
    }, [jeton, monId]);

    // Toutes les 5 secondes, et dès que l'app revient à l'écran
    useEffect(() => {
        if (!jeton) return undefined;
        const premier = setTimeout(synchroniserMessages, 0);
        const minuteur = setInterval(synchroniserMessages, 5000);
        const abonnement = AppState.addEventListener('change', (etat) => {
            if (etat === 'active') synchroniserMessages();
        });
        return () => {
            clearTimeout(premier);
            clearInterval(minuteur);
            abonnement.remove();
        };
    }, [jeton, synchroniserMessages]);

    // Conversations affichées : connecté → les vraies (+ celles des missions d'exemple), sinon la démonstration
    const toutesConversations = useMemo(() => {
        if (!jeton || !conversationsApi) return conversations;
        const titresApi = new Set(conversationsApi.map((c) => c.mission));
        const locales = conversations.filter(
            (c) => !CONVERSATIONS_INITIALES.some((d) => d.id === c.id) && !titresApi.has(c.mission)
        );
        return [...conversationsApi, ...locales];
    }, [jeton, conversationsApi, conversations]);

    // Modifie les messages d'une vraie conversation
    const majMessagesApi = (conversationId, changement) =>
        setConversationsApi((liste) =>
            liste?.map((c) => (c.id === conversationId ? { ...c, messages: changement(c.messages) } : c)) ?? liste
        );

    // Envoi au serveur : le message s'affiche tout de suite, puis est remplacé par celui enregistré en base
    const envoyerMessageServeur = (conversation, texte, image) => {
        const provisoire = { id: `tmp-${Date.now()}`, texte, image, de: 'moi', heure: heureActuelle() };
        majMessagesApi(conversation.id, (m) => [...m, provisoire]);
        const appel = image
            ? envoyerPhotoChatApi(conversation.missionIdServeur, image, jeton, monId)
            : envoyerMessageApi(conversation.missionIdServeur, texte, jeton, monId);
        appel
            .then((message) => {
                messagesVus.current?.add(message.idServeur);
                majMessagesApi(conversation.id, (m) => [
                    ...m.filter((x) => x.id !== provisoire.id && x.idServeur !== message.idServeur),
                    message,
                ]);
            })
            .catch((e) => {
                majMessagesApi(conversation.id, (m) => m.filter((x) => x.id !== provisoire.id));
                Alert.alert('Message non envoyé', e.message);
            });
    };

    // Changer d'onglet vide la pile (ferme les écrans ouverts)
    const changeTab = (nouvelOnglet) => {
        setPile([]);
        setTab(nouvelOnglet);
    };

    // Publication : la mission est ajoutée, l'écran de confirmation remplace le formulaire
    const publier = (donnees) => {
        const mission = publierMission(donnees);
        ouvrir('mission-publiee', { missionId: mission.id }, { remplacer: true });
    };

    // Ouvre une conversation et marque ses messages comme lus
    const ouvrirConversation = (id) => {
        const reelle = conversationsApi?.find((c) => c.id === id);
        if (reelle) {
            // Vraie conversation : lue dans l'app et en base
            setConversationsApi((liste) => liste.map((c) => (c.id === id ? { ...c, nonLus: 0 } : c)));
            if (reelle.nonLus) marquerLuApi(reelle.missionIdServeur, jeton).catch(() => {});
        } else {
            setConversations((liste) => liste.map((c) => (c.id === id ? { ...c, nonLus: 0 } : c)));
        }
        ouvrir('chat', { conversationId: id });
    };

    // Ajoute un message à une conversation
    const ajouterMessage = (conversationId, message, nonLus) => {
        setConversations((liste) =>
            liste.map((c) =>
                c.id === conversationId
                    ? { ...c, messages: [...c.messages, message], nonLus: nonLus(c) }
                    : c
            )
        );
    };

    // Envoi d'un message de ma part, texte ou photo (la conversation est lue : nonLus = 0)
    const envoyerMessage = (conversationId, texte, image = null) => {
        const reelle = conversationsApi?.find((c) => c.id === conversationId);
        if (reelle) {
            envoyerMessageServeur(reelle, texte, image);
            return;
        }
        ajouterMessage(
            conversationId,
            { id: String(Date.now()), texte, image, de: 'moi', heure: heureActuelle() },
            () => 0
        );

        // SIMULATION pour la démo : une fausse réponse arrive 1,5 s plus tard.
        // Elle sera remplacée par les vrais messages reçus depuis l'API.
        setTimeout(() => {
            // Une photo reçoit une réponse adaptée, un texte une réponse au hasard
            const texteReponse = image
                ? REPONSE_PHOTO
                : REPONSES_AUTO[Math.floor(Math.random() * REPONSES_AUTO.length)];
            const encoreOuverte = conversationOuverteRef.current === conversationId;
            ajouterMessage(
                conversationId,
                { id: `${Date.now()}-auto`, texte: texteReponse, de: 'autre', heure: heureActuelle() },
                // Conversation fermée entre-temps : le message compte comme non lu
                (c) => (encoreOuverte ? 0 : c.nonLus + 1)
            );
            // On lit la conversation : vibration. Sinon : notification locale.
            if (encoreOuverte) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } else {
                const conversation = conversations.find((c) => c.id === conversationId);
                envoyerNotification(conversation?.nom ?? 'Nouveau message', texteReponse, 1);
            }
        }, 1500);
    };

    // Conversation avec une personne pour une mission : existante, sinon créée. Renvoie son id.
    const creerConversation = (nom, titreMission) => {
        if (jeton && conversationsApi) {
            const reelle =
                conversationsApi.find((c) => c.nom === nom && c.mission === titreMission) ??
                conversationsApi.find((c) => c.mission === titreMission);
            if (reelle) return reelle.id;
            // Bricoleur tout juste accepté : la vraie conversation arrive à la prochaine synchro
            synchroniserMessages();
        }
        const existante = conversations.find((c) => c.nom === nom && c.mission === titreMission);
        if (existante) return existante.id;
        const id = `c${Date.now()}`;
        const nouvelle = { id, nom, mission: titreMission, nonLus: 0, messages: [] };
        setConversations((liste) => [nouvelle, ...liste]);
        return id;
    };

    // Ouvre (ou crée) la conversation avec une personne, par-dessus l'écran actuel
    const ouvrirChat = (nom, titreMission) => ouvrirConversation(creerConversation(nom, titreMission));

    // Message reçu d'une personne (SIMULATION côté client) : conversation trouvée ou créée,
    // message ajouté et compté comme non lu. Tout se fait dans le setState pour rester à jour
    // même quand c'est appelé plus tard par un minuteur.
    const recevoirMessage = (nom, titreMission, texte) => {
        const message = { id: `${Date.now()}-recu`, texte, de: 'autre', heure: heureActuelle() };
        setConversations((liste) => {
            const existante = liste.find((c) => c.nom === nom && c.mission === titreMission);
            if (existante) {
                return liste.map((c) =>
                    c.id === existante.id ? { ...c, messages: [...c.messages, message], nonLus: c.nonLus + 1 } : c
                );
            }
            return [{ id: `c${Date.now()}`, nom, mission: titreMission, nonLus: 1, messages: [message] }, ...liste];
        });
    };

    // Fonctions de navigation passées aux écrans
    const nav = {
        ouvrir,
        retour,
        retourAccueil,
        ouvrirChat,
        creerConversation,
        recevoirMessage,
        changerOnglet: changeTab,
    };

    // Conversation actuellement ouverte (ou undefined)
    const conversationOuverte =
        toutesConversations.find((c) => c.id === conversationOuverteId) ??
        conversations.find((c) => c.id === conversationOuverteId);

    // Écran du haut de la pile (null = écran de base de l'onglet) et sa mission
    const nomEcran = ecran?.nom ?? null;
    const missionId = ecran?.params.missionId;

    // Total des messages non lus, pour le badge de l'onglet Chat
    const totalNonLus = toutesConversations.reduce((total, c) => total + c.nonLus, 0);

    return (
        <View style={styles.container}>
            <View style={styles.contenu}>
                {/* Un écran est ouvert : il passe devant l'écran de base de l'onglet */}
                {nomEcran === 'detail' && (
                    <MissionDetail missionId={missionId} distanceKm={ecran.params.distanceKm} nav={nav} />
                )}
                {/* Publier n'est accessible qu'en mode client */}
                {nomEcran === 'publier' && estClient && <PublierScreen onPublish={publier} onBack={retour} />}
                {nomEcran === 'mission-publiee' && <MissionPublieeScreen missionId={missionId} nav={nav} />}
                {nomEcran === 'bricoleur-accepte' && <BricoleurAccepteScreen missionId={missionId} nav={nav} />}
                {nomEcran === 'suivi' && <SuiviMissionScreen missionId={missionId} nav={nav} />}
                {nomEcran === 'paiement' && <PaiementScreen missionId={missionId} nav={nav} />}
                {nomEcran === 'mission-terminee' && <MissionTermineeScreen missionId={missionId} nav={nav} />}
                {nomEcran === 'evaluation' && <EvaluationScreen missionId={missionId} nav={nav} />}
                {/* Écrans du parcours bricoleur */}
                {nomEcran === 'ma-candidature' && <MaCandidatureScreen missionId={missionId} nav={nav} />}
                {nomEcran === 'candidature-envoyee' && <CandidatureEnvoyeeScreen missionId={missionId} nav={nav} />}
                {nomEcran === 'mission-realisee' && <MissionRealiseeScreen missionId={missionId} nav={nav} />}
                {nomEcran === 'paiement-recu' && <PaiementRecuScreen missionId={missionId} nav={nav} />}
                {nomEcran === 'avis-client' && <AvisClientScreen missionId={missionId} nav={nav} />}
                {/* Écrans du profil */}
                {nomEcran === 'evaluations' && <EvaluationsScreen nav={nav} />}
                {nomEcran === 'paiements' && <PaiementsScreen nav={nav} />}
                {nomEcran === 'mon-compte' && <MonCompteScreen nav={nav} />}
                {nomEcran === 'chat' && conversationOuverte && (
                    <ChatScreen
                        conversation={conversationOuverte}
                        onBack={retour}
                        onSend={(texte, image) => envoyerMessage(conversationOuverte.id, texte, image)}
                        onOuvrirMission={(id) => ouvrir('detail', { missionId: id })}
                    />
                )}
                {/* Accueil : la liste, avec le bouton flottant "+" (mode client) pour publier */}
                {!ecran && tab === 'missions' && (
                    <>
                        <HomeScreen
                            missions={missions}
                            onSelectMission={(m) => ouvrir('detail', { missionId: m.id, distanceKm: m.distanceKm })}
                            onOuvrirProfil={() => changeTab('profil')}
                        />
                        {estClient && <BoutonAjouter onPress={() => ouvrir('publier')} />}
                    </>
                )}
                {/* Onglet Mes missions */}
                {!ecran && tab === 'mes-missions' && <MesMissionsScreen nav={nav} />}
                {/* Onglet Chat : la liste des conversations */}
                {!ecran && tab === 'messages' && (
                    <MessagesScreen conversations={toutesConversations} onOpen={ouvrirConversation} />
                )}
                {!ecran && tab === 'profil' && (
                    <ProfilScreen
                        notificationsOn={notificationsOn}
                        onChangeNotifications={changerNotifications}
                        nav={nav}
                    />
                )}
            </View>
            <BottomNav active={tab} onChange={changeTab} nonLus={totalNonLus} />
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    contenu: { flex: 1 },
});
