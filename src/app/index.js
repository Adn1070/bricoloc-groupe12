import { useMemo, useRef, useState } from 'react';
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
import { Feather, FontAwesome } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MainApp from '../components/main-app';
import Logo from '../components/logo';
import Bouton from '../components/bouton';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';
import { UtilisateurProvider } from '../utilisateur';
import { MissionsProvider } from '../missions';

// Les 3 rôles proposés à la connexion
const ROLES = [
  { key: 'client', label: 'Client', icon: 'user' },
  { key: 'bricoleur', label: 'Bricoleur', icon: 'tool' },
  { key: 'les_deux', label: 'Les deux', icon: 'users' },
];

// Connexions externes (pas encore branchées)
const SERVICES = [
  { key: 'apple', couleur: null },
  { key: 'google', couleur: '#DB4437' },
  { key: 'facebook', couleur: '#1877F2' },
];

// Champ de saisie avec icône à gauche, élément optionnel à droite et message d'erreur dessous
function Champ({ icone, erreur, droite, styles, colors, ref, ...props }) {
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
      {erreur && <Text style={styles.erreur}>{erreur}</Text>}
    </View>
  );
}

export default function LoginScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => creerStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  // Utilisateur connecté (null = écran de connexion)
  const [utilisateur, setUtilisateur] = useState(null);
  const [isSignup, setIsSignup] = useState(false);
  const [role, setRole] = useState('client');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [motDePasseVisible, setMotDePasseVisible] = useState(false);
  const [erreurs, setErreurs] = useState({});

  // Références des champs pour passer au suivant avec la touche "Suivant"
  const emailRef = useRef(null);
  const motDePasseRef = useRef(null);

  // Changement de rôle : vibration de sélection
  const choisirRole = (cle) => {
    Haptics.selectionAsync();
    setRole(cle);
  };

  // Vérifie les champs et renvoie les erreurs trouvées (objet vide si tout va bien)
  const valider = () => {
    const trouvees = {};
    if (isSignup && !nom.trim()) trouvees.nom = 'Le nom est obligatoire.';
    if (!email.trim() || !email.includes('@')) trouvees.email = 'Entre une adresse email valide.';
    if (motDePasse.length < 6) trouvees.motDePasse = 'Au moins 6 caractères.';
    return trouvees;
  };

  // Validation du formulaire : erreurs sous les champs, sinon création de l'utilisateur
  const handleSubmit = () => {
    const trouvees = valider();
    setErreurs(trouvees);
    if (Object.keys(trouvees).length > 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    Keyboard.dismiss();
    setUtilisateur({
      id: 'moi',
      nom: isSignup ? nom.trim() : 'Adnane',
      email: email.trim(),
      role,
    });
  };

  // Passage connexion <-> inscription (on efface les erreurs)
  const basculerMode = () => {
    setIsSignup(!isSignup);
    setErreurs({});
  };

  // Connexion Apple / Google / Facebook : pas encore disponible
  const connexionExterne = () => {
    Alert.alert('Bientôt disponible', 'La connexion avec ce service arrivera avec la version finale.');
  };

  // Déconnexion : retour à l'écran de connexion, mot de passe effacé
  const deconnexion = () => {
    setUtilisateur(null);
    setMotDePasse('');
    setErreurs({});
  };

  // Connecté : l'app principale, avec l'utilisateur et les missions accessibles partout
  if (utilisateur) {
    return (
      <UtilisateurProvider utilisateur={utilisateur} onDeconnexion={deconnexion}>
        <MissionsProvider>
          <MainApp />
        </MissionsProvider>
      </UtilisateurProvider>
    );
  }

  return (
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
          <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View>
          {/* En haut, centré : logo + slogan */}
          <View style={styles.logo}>
            <Logo taille={40} slogan />
          </View>

          {/* Choix du rôle : 3 tuiles côte à côte */}
          <Text style={styles.sectionTitre}>Choisis ton rôle</Text>
          <View style={styles.roles}>
            {ROLES.map((r) => {
              const actif = role === r.key;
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
                  // "Suivant" : passe au champ email
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => emailRef.current?.focus()}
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

          {/* Bouton principal */}
          <Bouton titre={isSignup ? 'Créer mon compte' : 'Se connecter'} onPress={handleSubmit} style={styles.bouton} />

          {/* Lien connexion <-> inscription */}
          <TouchableOpacity onPress={basculerMode} style={styles.lienZone}>
            <Text style={styles.lien}>{isSignup ? "J'ai déjà un compte" : 'Créer un compte'}</Text>
          </TouchableOpacity>

          {/* Séparateur "Ou continuer avec" */}
          <View style={styles.separateur}>
            <View style={styles.ligne} />
            <Text style={styles.separateurTexte}>Ou continuer avec</Text>
            <View style={styles.ligne} />
          </View>

          {/* Connexions externes : Apple, Google, Facebook */}
          <View style={styles.services}>
            {SERVICES.map((s) => (
                <TouchableOpacity key={s.key} style={styles.service} onPress={connexionExterne} activeOpacity={0.85}>
                  <FontAwesome name={s.key} size={22} color={s.couleur ?? colors.texte} />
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
  bouton: { marginTop: 12 },
  lienZone: { alignSelf: 'center', marginTop: 16, padding: 4 },
  lien: {
    ...TYPO.texte,
    fontFamily: FONTS.semi,
    color: JOUR.terracotta,
    textDecorationLine: 'underline',
  },
  // Séparateur : deux lignes fines autour du texte
  separateur: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24, marginBottom: 16 },
  ligne: { flex: 1, height: 1, backgroundColor: colors.bordure },
  separateurTexte: { ...TYPO.petit, color: colors.texteDiscret },
  // Boutons carrés des connexions externes
  services: { flexDirection: 'row', justifyContent: 'center', gap: 16 },
  service: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.bordure,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
