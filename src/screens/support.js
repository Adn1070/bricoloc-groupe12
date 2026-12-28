import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Badge from '../components/badge';
import Bouton from '../components/bouton';
import EnTete from '../components/en-tete';
import { SUJETS_SUPPORT, libelleSujet } from '../data/faq';
import { envoyerSupportApi, listeSupportApi, marquerSupportVuApi } from '../services/api';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useUtilisateur } from '../utilisateur';
import { ilYA } from '../utils/dates';

// Mêmes limites que le serveur (support.php)
const MIN_CARACTERES = 10;
const MAX_CARACTERES = 1000;

// Contacter le support : une nouvelle demande, puis mes demandes avec les réponses de l'équipe
export default function SupportScreen({ nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { jeton } = useUtilisateur();
    const [sujet, setSujet] = useState(null);
    const [message, setMessage] = useState('');
    const [envoi, setEnvoi] = useState(false);
    // null = pas encore chargé
    const [demandes, setDemandes] = useState(null);
    const [erreur, setErreur] = useState(null);

    // Mes demandes ; les réponses affichées sont marquées comme lues
    useEffect(() => {
        let actif = true;
        listeSupportApi(jeton)
            .then((liste) => {
                if (!actif) return;
                setDemandes(liste);
                if (liste.some((d) => d.nouvelle)) marquerSupportVuApi(jeton).catch(() => {});
            })
            .catch((e) => actif && setErreur(e.message));
        return () => {
            actif = false;
        };
    }, [jeton]);

    const pret = sujet && message.trim().length >= MIN_CARACTERES;

    const envoyer = async () => {
        Keyboard.dismiss();
        setEnvoi(true);
        try {
            setDemandes(await envoyerSupportApi(sujet, message.trim(), jeton));
            setErreur(null);
            setSujet(null);
            setMessage('');
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert('Demande envoyée', "L'équipe te répond ici, dans « Mes demandes ».");
        } catch (e) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            Alert.alert('Demande non envoyée', e.message);
        } finally {
            setEnvoi(false);
        }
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
            <EnTete titre="Contacter le support" onBack={nav.retour} />

            <Text style={styles.sectionTitre}>C’est à propos de…</Text>
            <View style={styles.puces}>
                {SUJETS_SUPPORT.map((s) => {
                    const actif = sujet === s.key;
                    return (
                        <TouchableOpacity
                            key={s.key}
                            style={[styles.puce, actif && styles.puceActive]}
                            onPress={() => {
                                Haptics.selectionAsync();
                                setSujet(s.key);
                            }}
                            activeOpacity={0.85}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: actif }}
                        >
                            <Text style={[styles.puceTexte, actif && { color: BLANC }]}>{s.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            <Text style={styles.sectionTitre}>Ton message</Text>
            <TextInput
                style={styles.champ}
                value={message}
                onChangeText={setMessage}
                placeholder="Explique ce qui se passe et sur quel écran. N’écris jamais ton mot de passe."
                placeholderTextColor={colors.texteDiscret}
                multiline
                maxLength={MAX_CARACTERES}
            />
            <Text style={styles.compteur}>
                {message.length}/{MAX_CARACTERES}
            </Text>
            <Bouton titre="Envoyer" icone="send" onPress={envoyer} desactive={!pret} chargement={envoi} />

            <Text style={[styles.sectionTitre, styles.mesDemandes]}>Mes demandes</Text>
            {!demandes && !erreur && <ActivityIndicator color={JOUR.terracotta} />}
            {erreur && <Text style={styles.vide}>{erreur}</Text>}
            {demandes?.length === 0 && <Text style={styles.vide}>Tu n’as encore rien envoyé.</Text>}
            {demandes?.map((d) => (
                <View key={d.id} style={styles.demande}>
                    <View style={styles.demandeHaut}>
                        <Text style={styles.demandeSujet}>{libelleSujet(d.sujet)}</Text>
                        <Badge statut={d.reponse ? 'terminee' : 'en_candidature'} texte={d.reponse ? 'Répondu' : 'En attente'} />
                    </View>
                    <Text style={styles.date}>{ilYA(d.date)}</Text>
                    <Text style={styles.texte}>{d.message}</Text>
                    {d.reponse && (
                        <View style={styles.reponse}>
                            <Text style={styles.reponseTitre}>Équipe Brico Loc · {ilYA(d.dateReponse)}</Text>
                            <Text style={styles.texte}>{d.reponse}</Text>
                        </View>
                    )}
                </View>
            ))}
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.fond },
        sectionTitre: { ...TYPO.h3, color: colors.texte, marginTop: 12, marginBottom: 12 },
        mesDemandes: { marginTop: 32 },
        puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
        puce: {
            paddingVertical: 9,
            paddingHorizontal: 14,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: colors.bordure,
            backgroundColor: colors.surface,
        },
        puceActive: { backgroundColor: JOUR.terracotta, borderColor: JOUR.terracotta },
        puceTexte: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texte },
        champ: {
            minHeight: 120,
            textAlignVertical: 'top',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.bordure,
            borderRadius: 10,
            padding: 16,
            ...TYPO.texte,
            color: colors.texte,
        },
        compteur: { ...TYPO.petit, color: colors.texteDiscret, textAlign: 'right', marginTop: 4, marginBottom: 12 },
        vide: { ...TYPO.texte, color: colors.texteDiscret },
        demande: {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.bordure,
            borderRadius: 14,
            padding: 16,
            marginBottom: 12,
        },
        demandeHaut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
        demandeSujet: { ...TYPO.texte, fontFamily: FONTS.semi, flex: 1, color: colors.texte },
        date: { ...TYPO.petit, color: colors.texteDiscret, marginBottom: 8 },
        texte: { ...TYPO.texte, lineHeight: 20, color: colors.texte },
        reponse: { marginTop: 12, padding: 12, borderRadius: 10, backgroundColor: colors.vertPale },
        reponseTitre: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire, marginBottom: 4 },
    });
