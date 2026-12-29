import { useMemo, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, Keyboard, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from '../components/bouton';
import EnTete from '../components/en-tete';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useUtilisateur } from '../utilisateur';
import { afficherNaissance } from '../utils/dates';
import { envoyerNotification } from '../utils/notifications';

// Adresse e-mail valide : texte@texte.texte
const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Champ avec libellé, bouton œil optionnel et erreur en rouge dessous
function Champ({ label, erreur, secret = false, styles, colors, ...props }) {
    const [visible, setVisible] = useState(false);
    return (
        <View style={styles.champBloc}>
            <Text style={styles.label}>{label}</Text>
            <View style={[styles.champ, erreur && { borderColor: colors.rouge }]}>
                <TextInput
                    style={styles.champInput}
                    placeholderTextColor={colors.texteDiscret}
                    secureTextEntry={secret && !visible}
                    autoCapitalize="none"
                    autoCorrect={false}
                    {...props}
                />
                {secret && (
                    // Bouton œil : afficher / cacher le mot de passe
                    <TouchableOpacity onPress={() => setVisible(!visible)} hitSlop={10}>
                        <Feather name={visible ? 'eye-off' : 'eye'} size={18} color={colors.texteDiscret} />
                    </TouchableOpacity>
                )}
            </View>
            {erreur && <Text style={styles.erreur}>{erreur}</Text>}
        </View>
    );
}

// Mon compte : carte d'identité, téléphone, adresse e-mail et mot de passe
export default function MonCompteScreen({ nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { utilisateur, changerEmail, changerMotDePasse, modifierProfil } = useUtilisateur();
    // Bouton en cours d'envoi : 'email' | 'mdp' | 'tel' | null
    const [envoi, setEnvoi] = useState(null);

    // Section téléphone (facultatif) : donné seulement à la personne avec qui tu fais une mission
    const [telephone, setTelephone] = useState(utilisateur.telephone ?? '');
    const telephoneChange = telephone.trim() !== (utilisateur.telephone ?? '');
    const enregistrerTelephone = async () => {
        Keyboard.dismiss();
        setEnvoi('tel');
        const ok = await modifierProfil({ telephone: telephone.trim() });
        setEnvoi(null);
        if (!ok) return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setBanniere(telephone.trim() ? 'Ton numéro de téléphone a été enregistré.' : 'Ton numéro de téléphone a été retiré.');
    };

    // Section e-mail
    const [modifEmail, setModifEmail] = useState(false);
    const [nouvelEmail, setNouvelEmail] = useState('');
    const [mdpEmail, setMdpEmail] = useState('');
    const [erreursEmail, setErreursEmail] = useState({});
    // Section mot de passe
    const [mdpActuel, setMdpActuel] = useState('');
    const [nouveauMdp, setNouveauMdp] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [erreurMdp, setErreurMdp] = useState(null);
    // Bannière verte après un changement réussi
    const [banniere, setBanniere] = useState(null);

    // Règles du nouveau mot de passe (les mêmes qu'à l'inscription et sur le serveur)
    const regles = [
        { label: 'Au moins 8 caractères', ok: nouveauMdp.length >= 8 },
        { label: 'Les deux mots de passe sont identiques', ok: nouveauMdp.length > 0 && nouveauMdp === confirmation },
    ];
    const mdpPret = mdpActuel.length > 0 && regles.every((r) => r.ok);

    // Changement enregistré en base : bannière verte + notification de sécurité
    const confirmerChangement = (quoi) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setBanniere(quoi === 'mot de passe' ? 'Ton mot de passe a été modifié.' : 'Ton adresse e-mail a été modifiée.');
        envoyerNotification(
            'Sécurité du compte',
            `Ton ${quoi} a été ${quoi === 'mot de passe' ? 'modifié' : 'modifiée'}. Si ce n'est pas toi, contacte le support.`,
            1
        );
    };

    // Changement d'e-mail : e-mail valide et différent ; le serveur vérifie le mot de passe actuel
    const enregistrerEmail = async () => {
        const email = nouvelEmail.trim();
        const erreurs = {};
        if (!EMAIL_VALIDE.test(email)) erreurs.email = 'Entre une adresse e-mail valide.';
        else if (email.toLowerCase() === utilisateur.email.toLowerCase()) {
            erreurs.email = "C'est déjà ton adresse actuelle.";
        }
        if (!mdpEmail) erreurs.mdp = 'Entre ton mot de passe actuel.';
        setErreursEmail(erreurs);
        if (Object.keys(erreurs).length > 0) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            return;
        }
        Keyboard.dismiss();
        setEnvoi('email');
        const erreur = await changerEmail(email, mdpEmail);
        setEnvoi(null);
        if (erreur) {
            setErreursEmail(/mot de passe/i.test(erreur) ? { mdp: erreur } : { email: erreur });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            return;
        }
        confirmerChangement('adresse e-mail');
        annulerEmail();
    };

    const annulerEmail = () => {
        setModifEmail(false);
        setNouvelEmail('');
        setMdpEmail('');
        setErreursEmail({});
    };

    // Changement de mot de passe : le serveur vérifie l'actuel et enregistre le nouveau (haché en bcrypt)
    const mettreAJourMdp = async () => {
        Keyboard.dismiss();
        setEnvoi('mdp');
        const erreur = await changerMotDePasse(mdpActuel, nouveauMdp);
        setEnvoi(null);
        if (erreur) {
            setErreurMdp(erreur);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            return;
        }
        confirmerChangement('mot de passe');
        setMdpActuel('');
        setNouveauMdp('');
        setConfirmation('');
        setErreurMdp(null);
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
            <EnTete titre="Mon compte" onBack={nav.retour} />

            {/* Bannière verte de confirmation */}
            {banniere && (
                <View style={styles.banniere}>
                    <Feather name="mail" size={18} color={JOUR.vert} />
                    <Text style={styles.banniereTexte}>{banniere}</Text>
                    <TouchableOpacity onPress={() => setBanniere(null)} hitSlop={10}>
                        <Feather name="x" size={16} color={colors.texteDiscret} />
                    </TouchableOpacity>
                </View>
            )}

            {/* Carte d'identité : obligatoire pour les missions */}
            <Text style={styles.sectionTitre}>Carte d’identité</Text>
            <TouchableOpacity style={styles.carte} onPress={() => nav.ouvrir('carte-identite')} activeOpacity={0.85}>
                <View style={styles.emailLigne}>
                    <Feather
                        name={utilisateur.identite === 'verifiee' ? 'check-circle' : 'shield'}
                        size={18}
                        color={utilisateur.identite === 'verifiee' ? JOUR.vert : JOUR.terracotta}
                    />
                    <Text style={styles.email}>
                        {utilisateur.identite === 'verifiee'
                            ? 'Identité vérifiée'
                            : utilisateur.identite === 'refusee'
                              ? 'Carte refusée : à renvoyer'
                              : 'À vérifier (recto + verso)'}
                    </Text>
                    <Feather name="chevron-right" size={18} color={colors.texteDiscret} />
                </View>
            </TouchableOpacity>

            {/* Date de naissance : lecture seule (elle sert à vérifier l'âge) */}
            {utilisateur.naissance && (
                <>
                    <Text style={styles.sectionTitre}>Date de naissance</Text>
                    <View style={styles.carte}>
                        <View style={styles.emailLigne}>
                            <Feather name="calendar" size={18} color={JOUR.terracotta} />
                            <Text style={styles.email}>{afficherNaissance(utilisateur.naissance)}</Text>
                        </View>
                        <Text style={styles.aideNaissance}>
                            Visible seulement par toi et l’équipe. Une erreur ? Écris au support.
                        </Text>
                    </View>
                </>
            )}

            {/* Section téléphone (facultatif) */}
            <Text style={styles.sectionTitre}>Téléphone</Text>
            <View style={[styles.carte, styles.formulaire]}>
                <Champ
                    label="Numéro (facultatif)"
                    styles={styles}
                    colors={colors}
                    value={telephone}
                    onChangeText={setTelephone}
                    keyboardType="phone-pad"
                    textContentType="telephoneNumber"
                    placeholder="+32 470 12 34 56"
                />
                <Text style={styles.aideTel}>
                    Visible seulement par la personne avec qui tu fais une mission (appel et WhatsApp).
                </Text>
                {telephoneChange && (
                    <Bouton titre="Enregistrer le numéro" onPress={enregistrerTelephone} chargement={envoi === 'tel'} />
                )}
            </View>

            {/* Section adresse e-mail */}
            <Text style={styles.sectionTitre}>Adresse e-mail</Text>
            <View style={styles.carte}>
                <View style={styles.emailLigne}>
                    <Feather name="mail" size={18} color={JOUR.terracotta} />
                    <Text style={styles.email} numberOfLines={1}>
                        {utilisateur.email}
                    </Text>
                    {!modifEmail && (
                        <TouchableOpacity onPress={() => setModifEmail(true)} hitSlop={8}>
                            <Text style={styles.lien}>Modifier</Text>
                        </TouchableOpacity>
                    )}
                </View>
                {modifEmail && (
                    <View style={styles.formulaire}>
                        <Champ
                            label="Nouvelle adresse e-mail"
                            styles={styles}
                            colors={colors}
                            value={nouvelEmail}
                            onChangeText={setNouvelEmail}
                            keyboardType="email-address"
                            placeholder="nom@exemple.be"
                            erreur={erreursEmail.email}
                        />
                        <Champ
                            label="Mot de passe actuel"
                            styles={styles}
                            colors={colors}
                            secret
                            value={mdpEmail}
                            onChangeText={setMdpEmail}
                            erreur={erreursEmail.mdp}
                        />
                        <View style={styles.boutonsRow}>
                            <Bouton titre="Annuler" variante="secondaire" onPress={annulerEmail} style={{ flex: 1 }} />
                            <Bouton titre="Enregistrer" onPress={enregistrerEmail} chargement={envoi === 'email'} style={{ flex: 1 }} />
                        </View>
                    </View>
                )}
            </View>

            {/* Section mot de passe */}
            <Text style={styles.sectionTitre}>Mot de passe</Text>
            <View style={[styles.carte, styles.formulaire]}>
                <Champ
                    label="Mot de passe actuel"
                    styles={styles}
                    colors={colors}
                    secret
                    value={mdpActuel}
                    onChangeText={(t) => {
                        setMdpActuel(t);
                        setErreurMdp(null);
                    }}
                    erreur={erreurMdp}
                />
                <Champ
                    label="Nouveau mot de passe"
                    styles={styles}
                    colors={colors}
                    secret
                    value={nouveauMdp}
                    onChangeText={setNouveauMdp}
                />
                <Champ
                    label="Confirmer le nouveau mot de passe"
                    styles={styles}
                    colors={colors}
                    secret
                    value={confirmation}
                    onChangeText={setConfirmation}
                />

                {/* Règles : vertes quand elles sont respectées */}
                <View style={styles.regles}>
                    {regles.map((r) => (
                        <View key={r.label} style={styles.regle}>
                            <Feather name={r.ok ? 'check-circle' : 'circle'} size={15} color={r.ok ? JOUR.vert : colors.texteDiscret} />
                            <Text style={[styles.regleTexte, r.ok && { color: JOUR.vert }]}>{r.label}</Text>
                        </View>
                    ))}
                </View>

                <Bouton titre="Mettre à jour" onPress={mettreAJourMdp} desactive={!mdpPret} chargement={envoi === 'mdp'} />
            </View>

            {/* Suppression du compte (demandée par Google Play et l'App Store) */}
            <TouchableOpacity style={styles.supprimer} onPress={() => nav.ouvrir('supprimer-compte')} hitSlop={8}>
                <Feather name="trash-2" size={16} color={colors.rouge} />
                <Text style={styles.supprimerTexte}>Supprimer mon compte</Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    banniere: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: colors.vertPale,
        borderRadius: 12,
        padding: 12,
        marginTop: 8,
    },
    banniereTexte: { flex: 1, ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texte },
    sectionTitre: { ...TYPO.h2, color: colors.texte, marginTop: 24, marginBottom: 8 },
    aideNaissance: { ...TYPO.petit, color: colors.texteDiscret, paddingBottom: 14 },
    aideTel: { ...TYPO.petit, color: colors.texteDiscret },
    carte: {
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.bordure,
        paddingHorizontal: 16,
    },
    emailLigne: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
    email: { flex: 1, ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texte },
    lien: { ...TYPO.texte, fontFamily: FONTS.semi, color: JOUR.terracotta },
    formulaire: { paddingVertical: 16, gap: 12 },
    boutonsRow: { flexDirection: 'row', gap: 12 },
    // Champs
    champBloc: { gap: 6 },
    label: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire },
    champ: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.inputFond,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 10,
        paddingHorizontal: 14,
    },
    champInput: { flex: 1, paddingVertical: 12, ...TYPO.texte, color: colors.texte },
    erreur: { ...TYPO.petit, color: colors.rouge },
    // Règles du mot de passe
    regles: { gap: 6, marginBottom: 4 },
    regle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    regleTexte: { ...TYPO.petit, color: colors.texteDiscret },
    // Lien discret, en rouge, tout en bas
    supprimer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 24, paddingVertical: 12 },
    supprimerTexte: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.rouge },
});
