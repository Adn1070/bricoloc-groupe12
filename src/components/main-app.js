import { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import HomeScreen from '../app/home';
import MissionDetail from '../screens/mission-detail';
import PublierScreen from '../screens/publier';
import MessagesScreen from '../screens/messages';
import ChatScreen from '../screens/chat';
import ProfilScreen from '../screens/profil';
import MesMissionsScreen from '../screens/mes-missions';
import BottomNav from './bottom-nav';
import BoutonAjouter from './bouton-ajouter';
import { MISSIONS_INITIALES } from '../data/missions';
import { CONVERSATIONS_INITIALES } from '../data/conversations';
import { useTheme } from '../theme';
import { useUtilisateur } from '../utilisateur';
import {
    activerNotifications,
    demanderPermissionNotifications,
    notificationsSontActives,
    envoyerNotification,
} from '../utils/notifications';

// Réponses possibles pour la simulation (démo)
const REPONSES_AUTO = ['Parfait, merci !', "D'accord, on fait comme ça.", 'Tu peux passer demain ?'];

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
    const { roleActif } = useUtilisateur();
    const estClient = roleActif === 'client';
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const [tab, setTab] = useState('missions');
    const [missions, setMissions] = useState(MISSIONS_INITIALES);
    const [selectedMission, setSelectedMission] = useState(null);
    const [conversations, setConversations] = useState(CONVERSATIONS_INITIALES);
    const [conversationOuverteId, setConversationOuverteId] = useState(null);
    const [notificationsOn, setNotificationsOn] = useState(notificationsSontActives);
    // Publier n'est plus un onglet : écran ouvert par le bouton "+" de l'accueil
    const [publierOuvert, setPublierOuvert] = useState(false);

    // Demande la permission de notifier à l'ouverture de l'app principale
    useEffect(() => {
        demanderPermissionNotifications();
    }, []);

    // Interrupteur "Notifications" du profil
    const changerNotifications = (actif) => {
        setNotificationsOn(actif);
        activerNotifications(actif);
    };

    // Copie de l'id ouvert, lisible plus tard dans le minuteur de la simulation
    const conversationOuverteRef = useRef(null);
    useEffect(() => {
        conversationOuverteRef.current = conversationOuverteId;
    }, [conversationOuverteId]);

    // Changer d'onglet ferme la mission et la conversation ouvertes
    const changeTab = (nouvelOnglet) => {
        setSelectedMission(null);
        setConversationOuverteId(null);
        setPublierOuvert(false);
        setTab(nouvelOnglet);
    };

    const publierMission = (nouvelleMission) => {
        setMissions([nouvelleMission, ...missions]);
        changeTab('missions');
    };

    // Ouvre une conversation et marque ses messages comme lus
    const ouvrirConversation = (id) => {
        setConversations((liste) => liste.map((c) => (c.id === id ? { ...c, nonLus: 0 } : c)));
        setConversationOuverteId(id);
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

    // Envoi d'un message de ma part (la conversation est lue : nonLus = 0)
    const envoyerMessage = (conversationId, texte) => {
        ajouterMessage(
            conversationId,
            { id: String(Date.now()), texte, de: 'moi', heure: heureActuelle() },
            () => 0
        );

        // SIMULATION pour la démo : une fausse réponse arrive 1,5 s plus tard.
        // Elle sera remplacée par les vrais messages reçus depuis l'API.
        setTimeout(() => {
            const texteReponse = REPONSES_AUTO[Math.floor(Math.random() * REPONSES_AUTO.length)];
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

    // Contacter le client d'une mission : conversation existante ou nouvelle
    const contacter = (mission) => {
        const existante = conversations.find(
            (c) => c.nom === mission.client && c.mission === mission.titre
        );
        let id = existante?.id;
        if (!existante) {
            id = `c${Date.now()}`;
            const nouvelle = { id, nom: mission.client, mission: mission.titre, nonLus: 0, messages: [] };
            setConversations((liste) => [nouvelle, ...liste]);
        }
        changeTab('messages');
        ouvrirConversation(id);
    };

    // Conversation actuellement ouverte (ou undefined)
    const conversationOuverte = conversations.find((c) => c.id === conversationOuverteId);

    // Total des messages non lus, pour le badge de l'onglet Chat
    const totalNonLus = conversations.reduce((total, c) => total + c.nonLus, 0);

    return (
        <View style={styles.container}>
            <View style={styles.contenu}>
                {/* Accueil : la liste, avec le bouton flottant "+" pour publier */}
                {tab === 'missions' && !selectedMission && !publierOuvert && (
                    <>
                        <HomeScreen missions={missions} onSelectMission={setSelectedMission} />
                        {estClient && <BoutonAjouter onPress={() => setPublierOuvert(true)} />}
                    </>
                )}
                {tab === 'missions' && selectedMission && (
                    <MissionDetail
                        mission={selectedMission}
                        onBack={() => setSelectedMission(null)}
                        onContacter={contacter}
                    />
                )}
                {/* Écran Publier ouvert depuis l'accueil, la flèche retour y revient */}
                {tab === 'missions' && publierOuvert && estClient && (
                    <PublierScreen onPublish={publierMission} onBack={() => setPublierOuvert(false)} />
                )}
                {/* Onglet Mes missions (écran provisoire) */}
                {tab === 'mes-missions' && <MesMissionsScreen />}
                {/* Onglet Chat : la discussion ouverte, sinon la liste */}
                {tab === 'messages' && conversationOuverte && (
                    <ChatScreen
                        conversation={conversationOuverte}
                        onBack={() => setConversationOuverteId(null)}
                        onSend={(texte) => envoyerMessage(conversationOuverte.id, texte)}
                    />
                )}
                {tab === 'messages' && !conversationOuverte && (
                    <MessagesScreen conversations={conversations} onOpen={ouvrirConversation} />
                )}
                {tab === 'profil' && (
                    <ProfilScreen
                        notificationsOn={notificationsOn}
                        onChangeNotifications={changerNotifications}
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
