import { useMemo } from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from './bouton';
import { TYPO, useTheme } from '../theme';

// Version des conditions (à changer si le texte change)
export const VERSION_CGU = '1.0 — décembre 2026';

// Conditions générales d'utilisation et politique de confidentialité (résumé clair, RGPD)
const SECTIONS = [
    {
        titre: '1. Le service',
        texte:
            "Brico Loc met en relation des clients qui ont un petit travail à faire et des bricoleurs de leur quartier, à Bruxelles. Brico Loc n'est pas l'employeur des bricoleurs : chaque mission est un accord entre le client et le bricoleur.",
    },
    {
        titre: '2. Ton compte',
        texte:
            "Tu dois avoir au moins 16 ans et donner des informations exactes. Ton mot de passe est personnel : il est enregistré chiffré (haché) et personne, même l'équipe, ne peut le lire.",
    },
    {
        titre: '3. Missions et paiement',
        texte:
            "Le client paie une fois le travail terminé. Brico Loc garde une commission fixe de 15 % du prix ; le bricoleur reçoit les 85 % restants. Le montant et la commission sont affichés avant de payer. Dans cette version, le paiement est enregistré sans vraie transaction bancaire (paiement sécurisé prévu avec Stripe).",
    },
    {
        titre: '4. Bon comportement',
        texte:
            "Sois respectueux dans le chat et dans les avis. Les avis doivent être honnêtes et porter sur une mission réellement faite. Les contenus insultants, frauduleux ou illégaux peuvent entraîner la suppression du compte.",
    },
    {
        titre: '5. Données personnelles (RGPD)',
        texte:
            "Nous enregistrons : ton nom, ton e-mail, ton rôle, ton quartier et ta position approximative, tes photos (profil, missions, chat), tes missions, candidatures, messages et avis. Elles servent uniquement à faire fonctionner l'app. Ton adresse exacte n'est jamais montrée aux autres ; les autres voient ton nom, ta photo, ton quartier, ta note et tes avis. Les données sont hébergées sur le serveur de l'EPHEC (Belgique) et ne sont jamais vendues.",
    },
    {
        titre: '6. Tes droits',
        texte:
            "Tu peux consulter et modifier tes informations dans le profil, et demander la suppression de ton compte et de tes données à l'équipe Brico Loc. Tu peux couper les notifications et la localisation à tout moment dans les réglages.",
    },
    {
        titre: '7. Projet étudiant',
        texte:
            "Brico Loc est un projet réalisé par le groupe 12 du cours Mobile Technology de l'EPHEC Bruxelles. Le service est fourni tel quel, sans garantie de disponibilité.",
    },
];

// Fenêtre plein écran avec les conditions. onAccepter (facultatif) affiche un bouton « J'accepte ».
export default function FenetreConditions({ visible, onClose, onAccepter }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
                <View style={styles.entete}>
                    <Text style={styles.titre}>Conditions générales</Text>
                    <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Fermer">
                        <Feather name="x" size={24} color={colors.texte} />
                    </TouchableOpacity>
                </View>
                <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}>
                    <Text style={styles.version}>Version {VERSION_CGU}</Text>
                    {SECTIONS.map((s) => (
                        <View key={s.titre} style={styles.section}>
                            <Text style={styles.sectionTitre}>{s.titre}</Text>
                            <Text style={styles.texte}>{s.texte}</Text>
                        </View>
                    ))}
                    {onAccepter && <Bouton titre="J'accepte" onPress={onAccepter} style={{ marginTop: 8 }} />}
                </ScrollView>
            </View>
        </Modal>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.fond },
        entete: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingBottom: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.bordure,
        },
        titre: { ...TYPO.h1, color: colors.texte },
        version: { ...TYPO.petit, color: colors.texteDiscret, marginBottom: 12 },
        section: { marginBottom: 18 },
        sectionTitre: { ...TYPO.h3, color: colors.texte, marginBottom: 6 },
        texte: { ...TYPO.texte, lineHeight: 21, color: colors.texteSecondaire },
    });
