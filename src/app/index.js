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
  TouchableWithoutFeedback,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MainApp from '../components/main-app';
import Logo from '../components/logo';
import Bouton from '../components/bouton';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { AGE_CLIENT, ageMinimum } from '../data/config';
import { ageDepuis, masqueNaissance, naissanceVersSql } from '../utils/dates';
import { UtilisateurProvider, ZONE_PAR_DEFAUT } from '../utilisateur';
import { MissionsProvider } from '../missions';
import FenetreConditions from '../components/conditions';
import FenetreFaq from '../components/faq';
import EcranChargement from '../components/ecran-chargement';
import MotDePasseOublie from '../screens/mot-de-passe-oublie';
import { useRetourAndroid } from '../hooks/use-retour-android';
import {
  connexionApi,
  definirSessionExpiree,
  enregistrerJetonPushApi,
  inscriptionApi,
  profilApi,
  versUtilisateurApp,
} from '../services/api';
import { effacerSession, lireSession, sauverSession } from '../services/session';

// Les 3 rôles proposés à l'inscription (à la connexion : seulement Client / Bricoleur)
const ROLES = [
  { key: 'client', label: 'Client', icon: 'user' },
  { key: 'bricoleur', label: 'Bricoleur', icon: 'tool' },
  { key: 'les_deux', label: 'Les deux', icon: 'users' },
];

// Problème avec la date de naissance tapée (null si tout va bien)
function erreurNaissance(texte, role) {
  const date = naissanceVersSql(texte);
  if (!date || ageDepuis(date) < 0) return 'Entre une date valide, par exemple 14/05/2001.';
  const age = ageDepuis(date);
  if (age < AGE_CLIENT) return `Il faut avoir au moins ${AGE_CLIENT} ans pour utiliser Brico Loc.`;
  if (age < ageMinimum(role)) return `Il faut avoir au moins ${ageMinimum(role)} ans pour être bricoleur. Tu peux t'inscrire comme client.`;
  return null;
}

// Champ de saisie avec icône à gauche, élément optionnel à droite, puis aide ou erreur dessous
function Champ({ icone, erreur, aide, droite, styles, colors, ref, ...props }) {
  return (
    <View style={styles.champBloc}>
      <View style={[styles.champ, erreur && { borderColor: JOUR.rouge }]}>
        <Feather name={icone} size={18} color={colors.texteDiscret} />
        <TextInput
          ref={ref}
          style={styles.champInput}
          placeholderTextColor={colors.texteDiscret}
          {...props}
        />
        {droite}
      </View>
      {erreur ? <Text style={styles.erreur}>{erreur}</Text> : aide && <Text style={styles.aide}>{aide}</Text>}
    </View>
  );
}

export default function LoginScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => creerStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  // Utilisateur connecté (null = écran de connexion)
  const [utilisateur, setUtilisateur] = useState(null);
  // Jeton de connexion renvoyé par l'API (le « badge » de l'utilisateur)
  const [jeton, setJeton] = useState(null);
  // true pendant qu'on relit la session enregistrée au démarrage
  const [verificationSession, setVerificationSession] = useState(true);
  // true pendant l'appel au serveur (roue d'attente sur le bouton)
  const [chargement, setChargement] = useState(false);
  // Message d'erreur renvoyé par le serveur (mauvais mot de passe, e-mail déjà utilisé…)
  const [erreurServeur, setErreurServeur] = useState(null);
  const [isSignup, setIsSignup] = useState(false);
  const [role, setRole] = useState('client');
  // Connexion : mode dans lequel on veut utiliser l'app (client ou bricoleur)
  const [modeConnexion, setModeConnexion] = useState('client');
  const [nom, setNom] = useState('');
  // Date de naissance telle qu'elle est tapée : « 14/05/2001 »
  const [naissance, setNaissance] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [motDePasseVisible, setMotDePasseVisible] = useState(false);
  const [erreurs, setErreurs] = useState({});
  // Conditions générales : case cochée et fenêtre de lecture
  const [cgu, setCgu] = useState(false);
  const [voirDocument, setVoirDocument] = useState(false);
  // Questions fréquentes, lisibles sans compte
  const [voirFaq, setVoirFaq] = useState(false);
  const [documentLegal, setDocumentLegal] = useState('cgu');
  const ouvrirDocument = (type) => {
    setDocumentLegal(type);
    setVoirDocument(true);
  };

  // Écran « mot de passe oublié » ouvert
  const [oubli, setOubli] = useState(false);
  // Écran de chargement : affiché au moins 1,4 s, puis fondu (chargementVisible = encore à l'écran)
  const [dureeMinimale, setDureeMinimale] = useState(false);
  const [chargementVisible, setChargementVisible] = useState(true);

  // Références des champs pour passer au suivant avec la touche "Suivant"
  const naissanceRef = useRef(null);
  const emailRef = useRef(null);
  const motDePasseRef = useRef(null);
  // true dès que la session a expiré (évite plusieurs messages d'affilée)
  const sessionExpiree = useRef(false);

  // Au démarrage : si un jeton est enregistré dans le téléphone, on reste connecté
  useEffect(() => {
    lireSession().then((session) => {
      if (session) {
        setJeton(session.jeton);
        setUtilisateur(session.utilisateur);
      }
      setVerificationSession(false);
    });
  }, []);

  // Durée minimale de l'écran de chargement (pour qu'il ne clignote pas)
  useEffect(() => {
    const t = setTimeout(() => setDureeMinimale(true), 1400);
    return () => clearTimeout(t);
  }, []);

  // Changement de rôle : vibration de sélection
  const choisirRole = (cle) => {
    Haptics.selectionAsync();
    if (isSignup) setRole(cle);
    else setModeConnexion(cle);
  };

  // Date complète : on dit tout de suite si elle ne va pas, sinon on passe au champ e-mail
  const changerNaissance = (texte) => {
    const date = masqueNaissance(texte);
    setNaissance(date);
    setErreurs((e) => ({ ...e, naissance: undefined }));
    if (date.length === 10 && date !== naissance && !erreurNaissance(date, role)) emailRef.current?.focus();
  };
  // Recalculée à chaque affichage : elle suit aussi le rôle choisi
  const problemeNaissance = naissance.length === 10 || erreurs.naissance ? erreurNaissance(naissance, role) : null;

  // Question Oui / Non qui attend la réponse (fenêtre du téléphone ou du navigateur)
  const demander = (titre, message, oui, non) =>
    new Promise((resoudre) =>
      Alert.alert(titre, message, [
        { text: non, style: 'cancel', onPress: () => resoudre(false) },
        { text: oui, onPress: () => resoudre(true) },
      ])
    );

  // Connexion dans un mode que le compte n'a pas (ex. compte client qui choisit « Bricoleur ») :
  // on propose de passer le compte en « Client et bricoleur ». Renvoie le profil serveur à utiliser.
  const verifierMode = async (reponse) => {
    const compte = reponse.utilisateur;
    if (compte.role === 'les_deux' || compte.role === modeConnexion) return compte;
    const libelle = compte.role === 'client' ? 'client' : 'bricoleur';
    const voulu = modeConnexion === 'client' ? 'client' : 'bricoleur';
    const accepter = await demander(
      `Ton compte est un compte ${libelle}`,
      `Veux-tu aussi l'utiliser comme ${voulu} ? Ton compte deviendra « Client et bricoleur » (tu pourras changer de mode depuis ton profil).${voulu === 'bricoleur' ? ` Il faut avoir au moins ${ageMinimum('bricoleur')} ans.` : ''}`,
      'Oui',
      `Non, rester ${libelle}`
    );
    if (!accepter) return compte;
    try {
      return await profilApi('modifier', { role: 'les_deux' }, reponse.jeton);
    } catch (e) {
      Alert.alert('Rôle non modifié', e.message);
      return compte;
    }
  };

  // Vérifie les champs et renvoie les erreurs trouvées (objet vide si tout va bien)
  const valider = () => {
    const trouvees = {};
    if (isSignup && !nom.trim()) trouvees.nom = 'Le nom est obligatoire.';
    if (isSignup && erreurNaissance(naissance, role)) trouvees.naissance = true;
    if (!email.trim() || !email.includes('@')) trouvees.email = 'Entre une adresse email valide.';
    if (motDePasse.length < 8) trouvees.motDePasse = 'Au moins 8 caractères.';
    if (isSignup && !cgu) trouvees.cgu = 'Coche cette case pour créer ton compte.';
    return trouvees;
  };

  // Ouvre la session : profil complété, jeton rangé dans le Keychain / Keystore (jamais le mot de passe)
  const ouvrirSession = async (nouveauJeton, compte, modeInitial) => {
    const profil = {
      ...ZONE_PAR_DEFAUT,
      ...Object.fromEntries(Object.entries(versUtilisateurApp(compte)).filter(([, v]) => v !== undefined)),
      modeInitial,
    };
    await sauverSession(nouveauJeton, profil);
    sessionExpiree.current = false;
    setJeton(nouveauJeton);
    setUtilisateur(profil);
  };

  // Mot de passe changé avec le code reçu par e-mail : connecté directement
  const apresReinitialisation = async (reponse) => {
    const mode = reponse.utilisateur.role === 'bricoleur' ? 'bricoleur' : 'client';
    await ouvrirSession(reponse.jeton, reponse.utilisateur, mode);
    setOubli(false);
    setMotDePasse('');
    Alert.alert('Mot de passe changé', 'Ton nouveau mot de passe est enregistré. Tu es connecté.');
  };

  // Validation du formulaire puis appel à l'API (connexion ou inscription)
  const handleSubmit = async () => {
    const trouvees = valider();
    setErreurs(trouvees);
    setErreurServeur(null);
    if (Object.keys(trouvees).length > 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    Keyboard.dismiss();
    setChargement(true);
    try {
      // Le serveur vérifie le compte et renvoie le jeton + le profil
      const reponse = isSignup
        ? await inscriptionApi({ nom: nom.trim(), naissance: naissanceVersSql(naissance), email: email.trim(), motDePasse, role, cgu })
        : await connexionApi(email.trim(), motDePasse);

      // Connexion : le mode choisi doit correspondre au compte (sinon on propose « les deux »)
      const compte = isSignup ? reponse.utilisateur : await verifierMode(reponse);
      // Mode de départ : la tuile choisie (connexion) ou le rôle choisi (inscription « les deux » = client)
      await ouvrirSession(reponse.jeton, compte, (isSignup ? role : modeConnexion) === 'bricoleur' ? 'bricoleur' : 'client');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErreurServeur(e.message);
    } finally {
      setChargement(false);
    }
  };

  // Passage connexion <-> inscription (on efface les erreurs)
  const basculerMode = () => {
    setIsSignup(!isSignup);
    setErreurs({});
    setErreurServeur(null);
  };

  // Retour d'Android : « mot de passe oublié » et l'inscription reviennent à la connexion
  // (une fois connecté, c'est main-app.js qui s'en occupe)
  useRetourAndroid(() => {
    if (utilisateur) return false;
    if (oubli) setOubli(false);
    else if (isSignup) basculerMode();
    else return false;
    return true;
  });

  // Déconnexion : retour à l'écran de connexion, formulaire vidé
  // compteSupprime : le compte n'existe plus, rien à prévenir côté serveur
  const deconnexion = ({ compteSupprime = false } = {}) => {
    // Ce téléphone ne doit plus recevoir les notifications de ce compte
    if (jeton && !compteSupprime) enregistrerJetonPushApi(null, jeton).catch(() => {});
    // On efface le jeton du téléphone : il faudra se reconnecter
    effacerSession();
    setJeton(null);
    setUtilisateur(null);
    // Formulaire vidé : la personne suivante sur ce téléphone ne voit pas le compte précédent
    setMotDePasse('');
    setNom('');
    setNaissance('');
    setEmail('');
    setCgu(false);
    setIsSignup(false);
    setErreurs({});
    if (compteSupprime) Alert.alert('Compte supprimé', 'Tes données ont été effacées. À bientôt peut-être !');
  };

  // Jeton refusé par le serveur (expiré après 30 jours, ou compte supprimé) : retour à la connexion
  // (plusieurs demandes peuvent échouer en même temps : un seul message)
  useEffect(() => {
    definirSessionExpiree(() => {
      if (sessionExpiree.current) return;
      sessionExpiree.current = true;
      effacerSession();
      setJeton(null);
      setUtilisateur(null);
      Alert.alert('Session expirée', 'Reconnecte-toi pour continuer.');
    });
    return () => definirSessionExpiree(null);
  }, []);

  // Écran de chargement posé par-dessus le contenu, jusqu'à la fin de son fondu
  const avecChargement = (contenu) => (
    <View style={styles.container}>
      {contenu}
      {chargementVisible && (
        <EcranChargement
          termine={!verificationSession && dureeMinimale}
          onFini={() => setChargementVisible(false)}
        />
      )}
    </View>
  );

  // Pendant la relecture de la session : seulement l'écran de chargement
  if (verificationSession) return avecChargement(null);

  // Connecté : l'app principale, avec l'utilisateur et les missions accessibles partout
  if (utilisateur) {
    return avecChargement(
      <UtilisateurProvider utilisateur={utilisateur} jeton={jeton} onDeconnexion={deconnexion}>
        <MissionsProvider>
          <MainApp />
        </MissionsProvider>
      </UtilisateurProvider>
    );
  }

  // Mot de passe oublié
  if (oubli) {
    return (
      <MotDePasseOublie
        emailInitial={email}
        onRetour={() => setOubli(false)}
        onConnecte={apresReinitialisation}
      />
    );
  }

  return avecChargement(
      <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Le clavier se ferme quand on fait glisser, les boutons restent cliquables */}
        <ScrollView
            contentContainerStyle={{ paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32, paddingHorizontal: 16 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
        >
          {/* Toucher en dehors des champs ferme le clavier */}
          <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false} disabled={Platform.OS === 'web'}>
          <View>
          {/* En haut, centré : logo + slogan */}
          <View style={styles.logo}>
            <Logo taille={40} slogan />
          </View>

          {/* Inscription : 3 rôles. Connexion : le mode dans lequel on entre (client ou bricoleur) */}
          <Text style={styles.sectionTitre}>{isSignup ? 'Je m’inscris comme' : 'Je me connecte en tant que'}</Text>
          <View style={styles.roles}>
            {(isSignup ? ROLES : ROLES.slice(0, 2)).map((r) => {
              const actif = (isSignup ? role : modeConnexion) === r.key;
              return (
                  <TouchableOpacity
                      key={r.key}
                      style={[styles.tuile, actif && styles.tuileActive]}
                      onPress={() => choisirRole(r.key)}
                      activeOpacity={0.85}
                  >
                    <Feather name={r.icon} size={22} color={actif ? BLANC : JOUR.terracotta} />
                    <Text style={[styles.tuileTexte, { color: actif ? BLANC : colors.texte }]}>{r.label}</Text>
                  </TouchableOpacity>
              );
            })}
          </View>

          {/* Champs du formulaire (le nom seulement en inscription) */}
          {isSignup && (
              <Champ
                  styles={styles}
                  colors={colors}
                  icone="user"
                  erreur={erreurs.nom}
                  value={nom}
                  onChangeText={setNom}
                  placeholder="Nom complet"
                  // "Suivant" : passe à la date de naissance
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => naissanceRef.current?.focus()}
              />
          )}

          {/* Date de naissance : tapée au clavier (plus rapide qu'un calendrier pour une date ancienne) */}
          {isSignup && (
              <Champ
                  ref={naissanceRef}
                  styles={styles}
                  colors={colors}
                  icone="calendar"
                  erreur={problemeNaissance}
                  aide={`${ageMinimum(role)} ans minimum. Les autres utilisateurs ne la voient pas.`}
                  value={naissance}
                  onChangeText={changerNaissance}
                  placeholder="Date de naissance (JJ/MM/AAAA)"
                  accessibilityLabel="Date de naissance, jour, mois et année"
                  keyboardType="number-pad"
                  inputMode="numeric"
                  maxLength={10}
              />
          )}

          <Champ
              ref={emailRef}
              styles={styles}
              colors={colors}
              icone="mail"
              erreur={erreurs.email}
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              autoCapitalize="none"
              keyboardType="email-address"
              // "Suivant" : passe au mot de passe
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => motDePasseRef.current?.focus()}
          />

          <Champ
              ref={motDePasseRef}
              styles={styles}
              colors={colors}
              icone="lock"
              erreur={erreurs.motDePasse}
              value={motDePasse}
              onChangeText={setMotDePasse}
              placeholder="Mot de passe"
              secureTextEntry={!motDePasseVisible}
              autoCapitalize="none"
              // Dernier champ : "OK" valide le formulaire
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              droite={
                // Bouton œil : afficher / cacher le mot de passe
                <TouchableOpacity onPress={() => setMotDePasseVisible(!motDePasseVisible)} hitSlop={10}>
                  <Feather name={motDePasseVisible ? 'eye-off' : 'eye'} size={18} color={colors.texteDiscret} />
                </TouchableOpacity>
              }
          />

          {/* Connexion : lien vers la réinitialisation du mot de passe */}
          {!isSignup && (
              <TouchableOpacity
                  onPress={() => {
                    setErreurServeur(null);
                    setOubli(true);
                  }}
                  style={styles.oubliZone}
                  hitSlop={8}
              >
                <Text style={styles.oubli}>Mot de passe oublié ?</Text>
              </TouchableOpacity>
          )}

          {/* Inscription : acceptation des conditions générales (obligatoire) */}
          {isSignup && (
              <View style={styles.champBloc}>
                <View style={styles.cguLigne}>
                  <TouchableOpacity
                      onPress={() => {
                        Haptics.selectionAsync();
                        setCgu(!cgu);
                      }}
                      hitSlop={8}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: cgu }}
                      style={[styles.caseCgu, cgu && styles.caseCguCochee]}
                  >
                    {cgu && <Feather name="check" size={14} color={BLANC} />}
                  </TouchableOpacity>
                  <Text style={styles.cguTexte}>
                    {"J'accepte les "}
                    <Text style={styles.cguLien} onPress={() => ouvrirDocument('cgu')}>
                      conditions générales
                    </Text>
                    {" et j'ai lu la "}
                    <Text style={styles.cguLien} onPress={() => ouvrirDocument('confidentialite')}>
                      politique de confidentialité
                    </Text>
                  </Text>
                </View>
                {erreurs.cgu && <Text style={styles.erreur}>{erreurs.cgu}</Text>}
              </View>
          )}
          <FenetreConditions type={documentLegal} visible={voirDocument} onClose={() => setVoirDocument(false)} />
          <FenetreFaq visible={voirFaq} onClose={() => setVoirFaq(false)} />

          {/* Erreur renvoyée par le serveur */}
          {erreurServeur && (
              <View style={styles.erreurServeur}>
                <Feather name="alert-circle" size={16} color={JOUR.rouge} />
                <Text style={styles.erreurServeurTexte}>{erreurServeur}</Text>
              </View>
          )}

          <Bouton
              titre={isSignup ? 'Créer mon compte' : 'Se connecter'}
              onPress={handleSubmit}
              chargement={chargement}
              style={styles.bouton}
          />

          {/* Lien connexion <-> inscription */}
          <TouchableOpacity onPress={basculerMode} style={styles.lienZone}>
            <Text style={styles.lien}>{isSignup ? "J'ai déjà un compte" : 'Créer un compte'}</Text>
          </TouchableOpacity>

          {/* Aide et textes légaux : lisibles même sans compte */}
          <View style={styles.legal}>
            <TouchableOpacity onPress={() => setVoirFaq(true)} hitSlop={8}>
              <Text style={styles.legalTexte}>Aide</Text>
            </TouchableOpacity>
            {[
              ['cgu', 'Conditions'],
              ['confidentialite', 'Confidentialité'],
              ['mentions', 'Mentions légales'],
            ].map(([type, label]) => (
                <TouchableOpacity key={type} onPress={() => ouvrirDocument(type)} hitSlop={8}>
                  <Text style={styles.legalTexte}>{label}</Text>
                </TouchableOpacity>
            ))}
          </View>
          </View>
          </TouchableWithoutFeedback>
        </ScrollView>
      </KeyboardAvoidingView>
  );
}

const creerStyles = (colors) =>
    StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.fond },
  logo: { alignItems: 'center', marginBottom: 32 },
  sectionTitre: { ...TYPO.h3, color: colors.texte, marginBottom: 12 },
  // Tuiles de rôle : arrondi 12, orange si choisie
  roles: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  tuile: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.bordure,
    backgroundColor: colors.surface,
  },
  tuileActive: { backgroundColor: JOUR.terracotta, borderColor: JOUR.terracotta },
  tuileTexte: { ...TYPO.petit, fontFamily: FONTS.semi },
  // Champ : arrondi 10, icône à gauche
  champBloc: { marginBottom: 12 },
  champ: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.bordure,
    borderRadius: 10,
    paddingHorizontal: 16,
  },
  champInput: { flex: 1, paddingVertical: 16, ...TYPO.texte, color: colors.texte },
  erreur: { ...TYPO.petit, color: JOUR.rouge, marginTop: 4, marginLeft: 4 },
  aide: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 4, marginLeft: 4 },
  bouton: { marginTop: 12 },
  // Lien « Mot de passe oublié ? », aligné à droite sous le champ
  oubliZone: { alignSelf: 'flex-end', marginTop: -4, marginBottom: 4, paddingVertical: 4 },
  oubli: { ...TYPO.petit, fontFamily: FONTS.semi, color: JOUR.terracotta },
  // Case à cocher des conditions générales
  cguLigne: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  caseCgu: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.bordure,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caseCguCochee: { backgroundColor: JOUR.terracotta, borderColor: JOUR.terracotta },
  cguTexte: { ...TYPO.petit, flex: 1, color: colors.texteSecondaire },
  cguLien: { fontFamily: FONTS.semi, color: JOUR.terracotta, textDecorationLine: 'underline' },
  // Liens légaux en bas de l'écran
  legal: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16, marginTop: 32 },
  legalTexte: { ...TYPO.petit, color: colors.texteDiscret, textDecorationLine: 'underline' },
  // Bandeau d'erreur du serveur
  erreurServeur: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    padding: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(217, 83, 79, 0.1)',
  },
  erreurServeurTexte: { ...TYPO.petit, color: JOUR.rouge, flex: 1 },
  lienZone: { alignSelf: 'center', marginTop: 16, padding: 4 },
  lien: {
    ...TYPO.texte,
    fontFamily: FONTS.semi,
    color: JOUR.terracotta,
    textDecorationLine: 'underline',
  },
});
