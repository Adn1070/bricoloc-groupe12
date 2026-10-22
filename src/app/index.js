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
import { BLANC, FONTS, useTheme } from '../theme';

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

            <TouchableOpacity style={styles.bouton} onPress={handleSubmit} activeOpacity={0.85}>
              <Text style={styles.boutonTexte}>{isSignup ? "S'inscrire" : 'Se connecter'}</Text>
            </TouchableOpacity>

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
  titre: {
    fontFamily: FONTS.extra,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -1,
    color: BLANC,
    marginTop: 32,
  },
  sousTitre: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: '#fbe6d8',
    marginTop: 12,
  },
  carte: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    marginHorizontal: 16,
    marginTop: -24,
    shadowColor: colors.ombre,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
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
    borderRadius: 14,
    padding: 16,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: colors.texte,
  },
  bouton: {
    backgroundColor: colors.boutonFond,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  boutonTexte: { fontFamily: FONTS.bold, fontSize: 15, color: colors.boutonTexte },
  lien: {
    fontFamily: FONTS.semi,
    fontSize: 13,
    color: colors.terracotta,
    textAlign: 'center',
    marginTop: 16,
  },
  minis: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, marginTop: 16, marginBottom: 32 },
  mini: { flex: 1, backgroundColor: colors.surface, borderRadius: 18, padding: 16 },
  miniTitre: { fontFamily: FONTS.bold, fontSize: 14, color: colors.texte, marginTop: 8 },
  miniTexte: { fontFamily: FONTS.regular, fontSize: 12, color: colors.texteDiscret, marginTop: 4 },
});