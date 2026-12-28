import { useMemo, useState } from 'react';
import { Alert, Keyboard, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from '../components/bouton';
import EnTete from '../components/en-tete';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useUtilisateur } from '../utilisateur';

const EFFACE = [
    'Ton nom, ton e-mail, ton téléphone et ta zone',
    "Ta photo de profil et ta carte d'identité",
    'Tes messages, tes photos et tes favoris',
    'Tes candidatures et tes missions encore ouvertes (annulées)',
];

// Supprimer mon compte : ce qui se passe, mot de passe, puis dernière confirmation
export default function SupprimerCompteScreen({ nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { supprimerCompte } = useUtilisateur();
    const [motDePasse, setMotDePasse] = useState('');
    const [visible, setVisible] = useState(false);
    const [erreur, setErreur] = useState(null);
    const [envoi, setEnvoi] = useState(false);

    const supprimer = async () => {
        setEnvoi(true);
        // null = supprimé : l'app est déjà revenue à l'écran de connexion
        const message = await supprimerCompte(motDePasse);
        if (!message) return;
        setEnvoi(false);
        setErreur(message);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    };

    const confirmer = () => {
        Keyboard.dismiss();
        setErreur(null);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        Alert.alert('Supprimer ton compte ?', 'Tu ne pourras pas revenir en arrière.', [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Supprimer', style: 'destructive', onPress: supprimer },
        ]);
    };

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
        >
            <EnTete titre="Supprimer mon compte" onBack={nav.retour} />

            <View style={styles.carte}>
                <Text style={styles.titre}>Effacé tout de suite</Text>
                {EFFACE.map((texte) => (
                    <View key={texte} style={styles.ligne}>
                        <Feather name="trash-2" size={16} color={colors.rouge} />
                        <Text style={styles.texte}>{texte}</Text>
                    </View>
                ))}
            </View>

            <View style={styles.info}>
                <Feather name="info" size={16} color={JOUR.terracotta} />
                <Text style={styles.texte}>
                    Tes missions terminées, tes paiements et tes avis restent, mais au nom de « Compte supprimé » : l’autre
                    personne garde son historique. Une mission en cours doit d’abord être terminée ou annulée.
                </Text>
            </View>

            <Text style={styles.label}>Ton mot de passe</Text>
            <View style={[styles.champ, erreur && { borderColor: colors.rouge }]}>
                <TextInput
                    style={styles.champInput}
                    value={motDePasse}
                    onChangeText={(t) => {
                        setMotDePasse(t);
                        setErreur(null);
                    }}
                    placeholder="Pour confirmer que c’est bien toi"
                    placeholderTextColor={colors.texteDiscret}
                    secureTextEntry={!visible}
                    autoCapitalize="none"
                    autoCorrect={false}
                />
                <TouchableOpacity onPress={() => setVisible(!visible)} hitSlop={10}>
                    <Feather name={visible ? 'eye-off' : 'eye'} size={18} color={colors.texteDiscret} />
                </TouchableOpacity>
            </View>
            {erreur && <Text style={styles.erreur}>{erreur}</Text>}

            <Bouton
                titre="Supprimer mon compte"
                icone="trash-2"
                variante="danger"
                onPress={confirmer}
                desactive={!motDePasse}
                chargement={envoi}
                style={styles.bouton}
            />
            <Bouton titre="Garder mon compte" variante="secondaire" onPress={nav.retour} style={styles.garder} />
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.fond },
        carte: {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.bordure,
            borderRadius: 14,
            padding: 16,
            gap: 12,
        },
        titre: { ...TYPO.h3, color: colors.texte },
        ligne: { flexDirection: 'row', gap: 12, alignItems: 'center' },
        texte: { ...TYPO.texte, flex: 1, lineHeight: 20, color: colors.texte },
        info: { flexDirection: 'row', gap: 10, marginTop: 16, padding: 12, borderRadius: 12, backgroundColor: colors.terracottaPale },
        label: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire, marginTop: 24, marginBottom: 6 },
        champ: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.bordure,
            borderRadius: 10,
            paddingHorizontal: 14,
        },
        champInput: { flex: 1, paddingVertical: 14, ...TYPO.texte, color: colors.texte },
        erreur: { ...TYPO.petit, color: colors.rouge, marginTop: 6 },
        bouton: { marginTop: 24 },
        garder: { marginTop: 12 },
    });
