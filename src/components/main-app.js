import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, View, StyleSheet } from 'react-native';
import * as Notifications from 'expo-notifications';
import HomeScreen from '../screens/accueil-bricoleur';
import AccueilClient from '../screens/accueil-client';
import MissionDetail from '../screens/mission-detail';
import PublierScreen from '../screens/publier';
import MissionPublieeScreen from '../screens/mission-publiee';
import BricoleurAccepteScreen from '../screens/bricoleur-accepte';
import SuiviMissionScreen from '../screens/suivi-mission';
import LitigeScreen from '../screens/litige';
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
import ProfilPublicScreen from '../screens/profil-public';
import FavorisScreen from '../screens/favoris';
import CarteIdentiteScreen from '../screens/carte-identite';
import AideScreen from '../screens/aide';
import SupportScreen from '../screens/support';
import SupprimerCompteScreen from '../screens/supprimer-compte';
import MesMissionsScreen from '../screens/mes-missions';
import BottomNav from './bottom-nav';
import BoutonAjouter from './bouton-ajouter';
import BanniereApp from './banniere-app';
import Introuvable from './introuvable';
import { useTheme } from '../theme';
import { useClavierOuvert } from '../hooks/use-clavier';
import { useRetourAndroid } from '../hooks/use-retour-android';
import { useUtilisateur } from '../utilisateur';
import { useMissions } from '../missions';
import { definirEcranJournal } from '../services/journal';
import {
    enregistrerJetonPushApi,
    envoyerMessageApi,
    envoyerPhotoChatApi,
    idConversation,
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

// Écrans qui demandent une carte d'identité vérifiée (publier une mission, candidater)
const ECRANS_AVEC_IDENTITE = ['publier', 'ma-candidature'];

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
    const { roleActif, jeton, utilisateur, exigerIdentite, definirOuvertureIdentite } = useUtilisateur();
    // Id en base de l'utilisateur connecté (pour savoir quels messages sont « les miens »)
    const monId = utilisateur?.idServeur;
    const estClient = roleActif === 'client';
    const styles = useMemo(() => creerStyles(colors), [colors]);
    // Clavier ouvert : la barre du bas se cache (elle ne remonte pas au-dessus du clavier)
    const clavierOuvert = useClavierOuvert();
    // Missions partagées (contexte), voir src/missions.js
    const { missions, publierMission } = useMissions();
    const [tab, setTab] = useState('missions');
    // Conversations locales (avant que la vraie conversation arrive du serveur)
    const [conversations, setConversations] = useState([]);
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
        // Publier / candidater : carte d'identité vérifiée obligatoire (sinon explication + lien)
        if (ECRANS_AVEC_IDENTITE.includes(nom) && !exigerIdentite({ nom, params })) return;
        setPile((p) => [...(remplacer ? p.slice(0, -1) : p), { nom, params }]);
    };
    // L'alerte « Vérifie ton identité » peut ouvrir l'écran de la carte
    useEffect(() => {
        definirOuvertureIdentite((suite) => setPile((p) => [...p, { nom: 'carte-identite', params: { ensuite: suite } }]));
    }, [definirOuvertureIdentite]);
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

    // --- Chat réel (messages.php) : une conversation par mission et par personne ---
    // null = pas encore chargé
    const [conversationsApi, setConversationsApi] = useState(null);
    // Copie lisible quand on touche une notification
    const conversationsApiRef = useRef(null);
    useEffect(() => {
        conversationsApiRef.current = conversationsApi;
    }, [conversationsApi]);

    // Missions lues au moment où on touche une notification (sans relancer l'abonnement)
    const missionsRef = useRef(missions);
    useEffect(() => {
        missionsRef.current = missions;
    }, [missions]);

    // Ouvre l'écran d'une notification (ou de la bannière web) : data { ecran, missionId, missionIdServeur }
    const ouvrirDepuisNotification = (data) => {
        const { ecran: nom, missionId, missionIdServeur, autreIdServeur } = data ?? {};
        if (!nom) return;
        // Nouveau message : on ouvre directement la conversation (mission + personne)
        if (nom === 'chat' && missionIdServeur) {
            const conversationId = autreIdServeur
                ? idConversation(missionIdServeur, autreIdServeur)
                : conversationsApiRef.current?.find((c) => c.missionIdServeur === Number(missionIdServeur))?.id;
            setTab('messages');
            if (conversationId) setPile([{ nom: 'chat', params: { conversationId } }]);
            return;
        }
        // Réponse du support : pas de mission, l'écran s'ouvre depuis le profil
        if (nom === 'support') {
            setTab('profil');
            setPile([{ nom, params: {} }]);
            return;
        }
        // Push du serveur : il ne connaît que l'id en base → on retrouve la mission du téléphone
        const id = missionIdServeur
            ? (missionsRef.current.find((m) => m.idServeur === Number(missionIdServeur))?.id ??
              `api-${missionIdServeur}`)
            : missionId;
        setTab('mes-missions');
        setPile([{ nom, params: { missionId: id } }]);
    };
    // Copie lisible par l'abonnement (créé une seule fois)
    const ouvrirDepuisNotificationRef = useRef(ouvrirDepuisNotification);
    useEffect(() => {
        ouvrirDepuisNotificationRef.current = ouvrirDepuisNotification;
    });

    // Toucher une notification du téléphone ouvre l'écran concerné, par-dessus l'onglet Mes missions
    useEffect(() => {
        const abonnement = Notifications.addNotificationResponseReceivedListener((reponse) =>
            ouvrirDepuisNotificationRef.current(reponse.notification.request.content.data)
        );
        return () => abonnement.remove();
    }, []);

    // Interrupteur "Notifications" du profil
    const changerNotifications = (actif) => {
        setNotificationsOn(actif);
        activerNotifications(actif);
    };

    // Conversation affichée (haut de la pile), et sa copie lisible dans la synchro des messages
    const conversationOuverteId = ecran?.nom === 'chat' ? ecran.params.conversationId : null;
    const conversationOuverteRef = useRef(null);
    useEffect(() => {
        conversationOuverteRef.current = conversationOuverteId;
    }, [conversationOuverteId]);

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
                                autreIdServeur: c.autreIdServeur,
                                cle: `msg-${m.idServeur}`,
                            });
                        }
                    })
                );
            }
            messagesVus.current = new Set(liste.flatMap((c) => c.messages.map((m) => m.idServeur)));
            // La conversation ouverte est lue au fur et à mesure
            const lue = liste.find((c) => c.id === ouverte);
            if (lue?.nonLus) marquerLuApi(lue.missionIdServeur, jeton, lue.autreIdServeur).catch(() => {});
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

    // Conversations affichées : celles du serveur + celles créées ici mais pas encore envoyées (1re question)
    const toutesConversations = useMemo(() => {
        if (!jeton || !conversationsApi) return conversations;
        // Conversations pas encore sur le serveur (question pas encore envoyée)
        const idsApi = new Set(conversationsApi.map((c) => c.id));
        const locales = conversations.filter((c) => !idsApi.has(c.id));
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
            ? envoyerPhotoChatApi(conversation.missionIdServeur, image, jeton, monId, conversation.autreIdServeur)
            : envoyerMessageApi(conversation.missionIdServeur, texte, jeton, monId, conversation.autreIdServeur);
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

    // Retour d'Android : écran précédent, puis accueil ; sur l'accueil, on quitte l'app
    useRetourAndroid(() => {
        if (pile.length > 0) retour();
        else if (tab !== 'missions') retourAccueil();
        else return false;
        return true;
    });

    // Publication : la mission est ajoutée, l'écran de confirmation remplace le formulaire
    const publier = async (donnees) => {
        const mission = await publierMission(donnees);
        // Refusée par le serveur : on reste sur le formulaire (un message d'erreur s'est affiché)
        if (mission) ouvrir('mission-publiee', { missionId: mission.id }, { remplacer: true });
    };

    // Ouvre une conversation et marque ses messages comme lus
    const ouvrirConversation = (id) => {
        const reelle = conversationsApi?.find((c) => c.id === id);
        if (reelle) {
            // Vraie conversation : lue dans l'app et en base
            setConversationsApi((liste) => liste.map((c) => (c.id === id ? { ...c, nonLus: 0 } : c)));
            if (reelle.nonLus) marquerLuApi(reelle.missionIdServeur, jeton, reelle.autreIdServeur).catch(() => {});
        } else {
            setConversations((liste) => liste.map((c) => (c.id === id ? { ...c, nonLus: 0 } : c)));
        }
        ouvrir('chat', { conversationId: id });
    };

    // Envoi d'un message (texte ou photo) dans une vraie conversation
    const envoyerMessage = (conversationId, texte, image = null) => {
        if (!exigerIdentite()) return;
        const reelle = conversationsApi?.find((c) => c.id === conversationId);
        if (reelle) {
            envoyerMessageServeur(reelle, texte, image);
            return;
        }
        // Nouvelle conversation (question avant candidature) : elle est créée sur le serveur par ce 1er message
        const brouillon = conversations.find((c) => c.id === conversationId && c.missionIdServeur && c.autreIdServeur);
        if (brouillon && jeton) {
            setConversationsApi((liste) => [{ ...brouillon, depuisApi: true }, ...(liste ?? []).filter((c) => c.id !== brouillon.id)]);
            envoyerMessageServeur(brouillon, texte, image);
            return;
        }
        // Conversation pas encore créée sur le serveur (bricoleur tout juste accepté) : on attend la synchro
        Alert.alert('Conversation en préparation', 'Réessaie dans quelques secondes.');
        synchroniserMessages();
    };

    // Conversation avec une personne pour une mission : existante, sinon créée. Renvoie son id.
    // ids = { missionIdServeur, autreIdServeur } : permet d'écrire avant l'acceptation (questions)
    const creerConversation = (nom, titreMission, ids = {}) => {
        const { missionIdServeur, autreIdServeur } = ids;
        if (missionIdServeur && autreIdServeur) {
            const id = idConversation(missionIdServeur, autreIdServeur);
            const connue = conversationsApi?.some((c) => c.id === id) || conversations.some((c) => c.id === id);
            if (!connue) {
                const nouvelle = { id, nom, mission: titreMission, missionIdServeur, autreIdServeur, nonLus: 0, messages: [] };
                setConversations((liste) => [nouvelle, ...liste]);
            }
            return id;
        }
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
    const ouvrirChat = (nom, titreMission, ids) => ouvrirConversation(creerConversation(nom, titreMission, ids));

    // Fonctions de navigation passées aux écrans
    const nav = {
        ouvrir,
        retour,
        retourAccueil,
        ouvrirChat,
        creerConversation,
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
                {nomEcran === 'litige' && <LitigeScreen missionId={missionId} nav={nav} />}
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
                {nomEcran === 'favoris' && <FavorisScreen nav={nav} />}
                {nomEcran === 'aide' && <AideScreen nav={nav} />}
                {nomEcran === 'support' && <SupportScreen nav={nav} />}
                {nomEcran === 'supprimer-compte' && <SupprimerCompteScreen nav={nav} />}
                {nomEcran === 'carte-identite' && <CarteIdentiteScreen nav={nav} ensuite={ecran?.params.ensuite} />}
                {nomEcran === 'profil-public' && (
                    <ProfilPublicScreen
                        key={ecran.params.utilisateurId}
                        utilisateurId={ecran.params.utilisateurId}
                        nom={ecran.params.nom}
                        nav={nav}
                    />
                )}
                {/* Conversation pas encore arrivée (ex. ouverte depuis une notification) : attente, puis message */}
                {nomEcran === 'chat' && !conversationOuverte && (
                    <Introuvable
                        chargement={Boolean(jeton) && conversationsApi === null}
                        titre="Conversation introuvable"
                        texte="Elle apparaîtra dès qu’un message aura été échangé."
                        onBack={retour}
                    />
                )}
                {nomEcran === 'chat' && conversationOuverte && (
                    <ChatScreen
                        conversation={conversationOuverte}
                        onBack={retour}
                        onSend={(texte, image) => envoyerMessage(conversationOuverte.id, texte, image)}
                        onOuvrirMission={(id) => ouvrir('detail', { missionId: id })}
                        onOuvrirProfil={(utilisateurId, nom) => ouvrir('profil-public', { utilisateurId, nom })}
                    />
                )}
                {/* Accueil CLIENT : publier et suivre ses missions (+ bouton flottant pour publier) */}
                {!ecran && tab === 'missions' && estClient && (
                    <>
                        <AccueilClient
                            nav={nav}
                            onPublier={() => ouvrir('publier')}
                            onOuvrirProfil={() => changeTab('profil')}
                        />
                        <BoutonAjouter onPress={() => ouvrir('publier')} />
                    </>
                )}
                {/* Accueil BRICOLEUR : les missions disponibles autour de soi */}
                {!ecran && tab === 'missions' && !estClient && (
                    <HomeScreen
                        missions={missions}
                        onSelectMission={(m) => ouvrir('detail', { missionId: m.id, distanceKm: m.distanceKm })}
                        onOuvrirProfil={() => changeTab('profil')}
                    />
                )}
                {/* Onglet Mes missions */}
                {!ecran && tab === 'mes-missions' && <MesMissionsScreen nav={nav} />}
                {/* Onglet Chat : la liste des conversations */}
                {!ecran && tab === 'messages' && (
                    <MessagesScreen
                        conversations={toutesConversations.filter((c) => c.depuisApi || c.messages.length > 0)}
                        onOpen={ouvrirConversation}
                    />
                )}
                {!ecran && tab === 'profil' && (
                    <ProfilScreen
                        notificationsOn={notificationsOn}
                        onChangeNotifications={changerNotifications}
                        nav={nav}
                    />
                )}
            </View>
            {/* Barre du bas : cachée dans une conversation et pendant la saisie */}
            {nomEcran !== 'chat' && !clavierOuvert && (
                <BottomNav active={tab} onChange={changeTab} nonLus={totalNonLus} mode={estClient ? 'client' : 'bricoleur'} />
            )}
            {/* Bannière des nouveautés (version web : remplace les notifications du téléphone) */}
            <BanniereApp onOuvrir={ouvrirDepuisNotification} />
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    contenu: { flex: 1 },
});
