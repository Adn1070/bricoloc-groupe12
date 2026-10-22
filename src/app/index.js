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
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MainApp from '../components/main-app';
import Logo from '../components/logo';
import Bouton from '../components/bouton';
import { BLANC, FONTS, TYPO, useTheme } from '../theme';

export default function LoginScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => creerStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');

  // Références des champs pour passer au suivant avec la touche "Suivant"
  const emailRef = useRef(null);
  const motDePasseRef = useRef(null);

  const handleSubmit = () => {
    if (isSignup) {
      console.log('Inscription :', { nom, email, motDePasse });
    } else {
      console.log('Connexion :', { email, motDePasse });
    }
    setIsLoggedIn(true);
  };

  if (isLoggedIn) {
    return <MainApp onLogout={() => setIsLoggedIn(false)} />;
  }

  return (
      <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Le clavier se ferme quand on fait glisser, les boutons restent cliquables */}
        <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
        >
          {/* Toucher en dehors des champs ferme le clavier */}
          <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View>
          <View style={[styles.hero, { paddingTop: insets.top + 24 }]}>
            <Logo clair />
            <Text style={styles.titre}>Un coup de main, près de chez vous.</Text>
            <Text style={styles.sousTitre}>Des voisins pour tous vos petits travaux.</Text>
          </View>

          <View style={styles.carte}>
            {isSignup && (
                <>
                  <Text style={styles.label}>Nom complet</Text>
                  <TextInput
                      style={styles.input}
                      value={nom}
                      onChangeText={setNom}
                      placeholder="Adnane El Filali"
                      placeholderTextColor={colors.texteDiscret}
                      // "Suivant" : passe au champ email
                      returnKeyType="next"
                      submitBehavior="submit"
                      onSubmitEditing={() => emailRef.current?.focus()}
                  />
                </>
            )}

            <Text style={styles.label}>Email</Text>
            <TextInput
                ref={emailRef}
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="prenom@mail.be"
                placeholderTextColor={colors.texteDiscret}
                autoCapitalize="none"
                keyboardType="email-address"
                // "Suivant" : passe au mot de passe
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => motDePasseRef.current?.focus()}
            />

            <Text style={styles.label}>Mot de passe</Text>
            <TextInput
                ref={motDePasseRef}
                style={styles.input}
                value={motDePasse}
                onChangeText={setMotDePasse}
                placeholder="••••••••"
                placeholderTextColor={colors.texteDiscret}
                secureTextEntry
                // Dernier champ : "OK" ferme le clavier
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
            />

            {/* Bouton principal du design system */}
            <Bouton titre={isSignup ? "S'inscrire" : 'Se connecter'} onPress={handleSubmit} style={styles.bouton} />

            <TouchableOpacity onPress={() => setIsSignup(!isSignup)}>
              <Text style={styles.lien}>
                {isSignup ? 'Déjà un compte ? Se connecter' : "Pas encore de compte ? S'inscrire"}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.minis}>
            <View style={styles.mini}>
              <Feather name="map-pin" size={20} color={colors.terracotta} />
              <Text style={styles.miniTitre}>Local</Text>
              <Text style={styles.miniTexte}>Proche de vous</Text>
            </View>
            <View style={styles.mini}>
              <Feather name="shield" size={20} color={colors.terracotta} />
              <Text style={styles.miniTitre}>Fiable</Text>
              <Text style={styles.miniTexte}>Profils vérifiés</Text>
            </View>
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
  hero: {
    backgroundColor: colors.terracotta,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  // Accroche de connexion en Poppins (titre)
  titre: {
    fontFamily: FONTS.titre,
    fontSize: 30,
    lineHeight: 38,
    color: BLANC,
    marginTop: 32,
  },
  sousTitre: {
    ...TYPO.texte,
    color: '#fbe6d8',
    marginTop: 12,
  },
  carte: {
    // Carte : arrondi 14, fine bordure, sans ombre
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.bordure,
    padding: 16,
    marginHorizontal: 16,
    marginTop: -24,
  },
  label: {
    fontFamily: FONTS.semi,
    fontSize: 12,
    color: '#6c7b84',
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    backgroundColor: colors.inputFond,
    borderWidth: 1,
    borderColor: colors.bordure,
    borderRadius: 10,
    padding: 16,
    ...TYPO.texte,
    color: colors.texte,
  },
  bouton: { marginTop: 16 },
  lien: {
    fontFamily: FONTS.semi,
    fontSize: 13,
    color: colors.terracotta,
    textAlign: 'center',
    marginTop: 16,
  },
  minis: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, marginTop: 16, marginBottom: 32 },
  mini: { flex: 1, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.bordure, padding: 16 },
  miniTitre: { ...TYPO.h3, color: colors.texte, marginTop: 8 },
  miniTexte: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 4 },
});