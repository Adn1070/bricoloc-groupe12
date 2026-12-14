import { useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Keyboard,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from '../components/bouton';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';
import { motDePasseOublieApi } from '../services/api';

// Mot de passe oublié, en 3 étapes :
// 1. l'e-mail → le serveur envoie un code à 6 chiffres
// 2. le code → vérifié tout de suite par le serveur
// 3. le nouveau mot de passe → connecté directement
// Les 3 étapes et leurs textes
const ETAPES = ['email', 'code', 'mdp'];
const TEXTES = {
    email: {
        icone: 'lock',
        titre: 'Mot de passe oublié ?',
        texte: 'Entre l’e-mail de ton compte. On t’envoie un code à 6 chiffres pour vérifier que c’est bien toi.',
        bouton: 'Recevoir le code',
    },
    code: { icone: 'mail', titre: 'Vérifie tes e-mails', texte: '', bouton: 'Vérifier le code' },
    mdp: {
        icone: 'shield',
        titre: 'Nouveau mot de passe',
        texte: 'Code vérifié. Choisis ton nouveau mot de passe (8 caractères minimum).',
        bouton: 'Changer mon mot de passe',
    },
};

export default function MotDePasseOublie({ emailInitial = '', onRetour, onConnecte }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();

    const [etape, setEtape] = useState('email'); // 'email' → 'code' → 'mdp'
    const [email, setEmail] = useState(emailInitial);
    const [code, setCode] = useState('');
    const [motDePasse, setMotDePasse] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [visible, setVisible] = useState(false);
    const [chargement, setChargement] = useState(false);
    const [erreur, setErreur] = useState(null);
    const [info, setInfo] = useState(null);
    // Secondes avant de pouvoir renvoyer un code (le serveur impose 1 minute)
    const [attente, setAttente] = useState(0);
    const motDePasseRef = useRef(null);
    const confirmationRef = useRef(null);

    // Compte à rebours du bouton « Renvoyer le code »
    useEffect(() => {
        if (attente <= 0) return;
        const t = setTimeout(() => setAttente(attente - 1), 1000);
        return () => clearTimeout(t);
    }, [attente]);

    // Étape 1 (et « Renvoyer ») : demande d'un code par e-mail
    const envoyerCode = async () => {
        setErreur(null);
        if (!email.trim().includes('@')) {
            setErreur('Entre une adresse e-mail valide.');
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            return;
        }
        Keyboard.dismiss();
        setChargement(true);
        try {
            const r = await motDePasseOublieApi('demander', { email: email.trim() });
            setInfo(r.message);
            setEtape('code');
            setAttente(60);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch (e) {
            setErreur(e.message);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } finally {
            setChargement(false);
        }
    };

    // Étape 2 : le serveur vérifie le code avant de passer au mot de passe
    const verifierCode = async () => {
        setErreur(null);
        if (code.length !== 6) return setErreur('Le code contient 6 chiffres.');
        Keyboard.dismiss();
        setChargement(true);
        try {
            await motDePasseOublieApi('verifier', { email: email.trim(), code });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setEtape('mdp');
        } catch (e) {
            setErreur(e.message);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } finally {
            setChargement(false);
        }
    };

    // Étape 3 : nouveau mot de passe (le code est revérifié par le serveur)
    const changer = async () => {
        setErreur(null);
        if (motDePasse.length < 8) return setErreur('Le mot de passe doit faire au moins 8 caractères.');
        if (motDePasse !== confirmation) return setErreur('Les deux mots de passe ne sont pas identiques.');
        Keyboard.dismiss();
        setChargement(true);
        try {
            const r = await motDePasseOublieApi('changer', { email: email.trim(), code, mot_de_passe: motDePasse });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            await onConnecte(r);
        } catch (e) {
            setErreur(e.message);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            setChargement(false);
        }
    };

    // Champ avec icône, comme sur l'écran de connexion
    const champ = (icone, props, droite) => (
        <View style={styles.champ}>
            <Feather name={icone} size={18} color={colors.texteDiscret} />
            <TextInput style={styles.champInput} placeholderTextColor={colors.texteDiscret} {...props} />
            {droite}
        </View>
    );

    const oeil = (
        <TouchableOpacity onPress={() => setVisible(!visible)} hitSlop={10}>
            <Feather name={visible ? 'eye-off' : 'eye'} size={18} color={colors.texteDiscret} />
        </TouchableOpacity>
    );

    return (
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
                contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32, paddingHorizontal: 16 }}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
            >
                <TouchableOpacity onPress={onRetour} style={styles.retour} hitSlop={10}>
                    <Feather name="arrow-left" size={22} color={colors.texte} />
                </TouchableOpacity>

                <View style={styles.pastille}>
                    <Feather name={TEXTES[etape].icone} size={26} color={JOUR.terracotta} />
                </View>
                {/* Avancement : 3 traits, orange jusqu'à l'étape en cours */}
                <View style={styles.etapes}>
                    {ETAPES.map((e, i) => (
                        <View
                            key={e}
                            style={[styles.trait, i <= ETAPES.indexOf(etape) && { backgroundColor: JOUR.terracotta }]}
                        />
                    ))}
                </View>
                <Text style={styles.titre}>{TEXTES[etape].titre}</Text>
                <Text style={styles.texte}>
                    {etape === 'code'
                        ? `Entre le code à 6 chiffres envoyé à ${email.trim()}. Pense à regarder dans les spams.`
                        : TEXTES[etape].texte}
                </Text>

                {etape === 'email' ? (
                    <>
                        {champ('mail', {
                            value: email,
                            onChangeText: setEmail,
                            placeholder: 'Email',
                            autoCapitalize: 'none',
                            keyboardType: 'email-address',
                            autoComplete: 'email',
                            returnKeyType: 'send',
                            onSubmitEditing: envoyerCode,
                        })}
                    </>
                ) : etape === 'code' ? (
                    <>
                        {/* Code : gros chiffres espacés, collage automatique depuis l'e-mail */}
                        <TextInput
                            style={styles.code}
                            value={code}
                            onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                            placeholder="000000"
                            placeholderTextColor={colors.bordure}
                            keyboardType="number-pad"
                            textContentType="oneTimeCode"
                            autoComplete="one-time-code"
                            maxLength={6}
                            returnKeyType="done"
                            onSubmitEditing={verifierCode}
                            autoFocus
                        />
                    </>
                ) : (
                    <>
                        {champ('lock', {
                            ref: motDePasseRef,
                            value: motDePasse,
                            onChangeText: setMotDePasse,
                            placeholder: 'Nouveau mot de passe (8 caractères min.)',
                            secureTextEntry: !visible,
                            autoCapitalize: 'none',
                            textContentType: 'newPassword',
                            autoFocus: true,
                            returnKeyType: 'next',
                            submitBehavior: 'submit',
                            onSubmitEditing: () => confirmationRef.current?.focus(),
                        }, oeil)}
                        {champ('check-circle', {
                            ref: confirmationRef,
                            value: confirmation,
                            onChangeText: setConfirmation,
                            placeholder: 'Confirme le mot de passe',
                            secureTextEntry: !visible,
                            autoCapitalize: 'none',
                            returnKeyType: 'done',
                            onSubmitEditing: changer,
                        })}
                    </>
                )}

                {info && etape === 'code' && !erreur && (
                    <View style={[styles.bandeau, { backgroundColor: colors.vertPale }]}>
                        <Feather name="send" size={16} color={JOUR.vert} />
                        <Text style={[styles.bandeauTexte, { color: JOUR.vert }]}>{info}</Text>
                    </View>
                )}
                {erreur && (
                    <View style={[styles.bandeau, { backgroundColor: 'rgba(217, 83, 79, 0.1)' }]}>
                        <Feather name="alert-circle" size={16} color={JOUR.rouge} />
                        <Text style={[styles.bandeauTexte, { color: JOUR.rouge }]}>{erreur}</Text>
                    </View>
                )}

                <Bouton
                    titre={TEXTES[etape].bouton}
                    onPress={{ email: envoyerCode, code: verifierCode, mdp: changer }[etape]}
                    chargement={chargement}
                    style={styles.bouton}
                />

                {etape === 'code' && (
                    <View style={styles.liens}>
                        <TouchableOpacity onPress={envoyerCode} disabled={attente > 0 || chargement} hitSlop={6}>
                            <Text style={[styles.lien, attente > 0 && { color: colors.texteDiscret, textDecorationLine: 'none' }]}>
                                {attente > 0 ? `Renvoyer le code (${attente} s)` : 'Renvoyer le code'}
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => {
                                setEtape('email');
                                setCode('');
                                setErreur(null);
                            }}
                            hitSlop={6}
                        >
                            <Text style={styles.lien}>Changer d’e-mail</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.fond },
        retour: { width: 40, height: 40, justifyContent: 'center', marginBottom: 16 },
        etapes: { flexDirection: 'row', gap: 6, marginBottom: 16 },
        trait: { width: 28, height: 4, borderRadius: 2, backgroundColor: colors.bordure },
        pastille: {
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: colors.terracottaPale,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
        },
        titre: { ...TYPO.h1, color: colors.texte, marginBottom: 8 },
        texte: { ...TYPO.texte, color: colors.texteSecondaire, marginBottom: 24, lineHeight: 21 },
        champ: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.bordure,
            borderRadius: 10,
            paddingHorizontal: 16,
            marginBottom: 12,
        },
        champInput: { flex: 1, paddingVertical: 16, ...TYPO.texte, color: colors.texte },
        code: {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.bordure,
            borderRadius: 10,
            paddingVertical: 14,
            marginBottom: 12,
            textAlign: 'center',
            fontFamily: FONTS.titre,
            fontSize: 28,
            letterSpacing: 10,
            color: colors.texte,
        },
        bandeau: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10, marginTop: 4 },
        bandeauTexte: { ...TYPO.petit, flex: 1 },
        bouton: { marginTop: 12 },
        liens: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
        lien: { ...TYPO.texte, fontFamily: FONTS.semi, color: JOUR.terracotta, textDecorationLine: 'underline' },
    });
