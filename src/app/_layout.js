import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useEffect } from 'react';
import { KeyboardAvoidingView, Platform, View, useWindowDimensions } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
// Polices du design system : Inter (texte) et Poppins (titres)
import {
    useFonts,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
} from '@expo-google-fonts/inter';
import { Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import { AppThemeProvider, useTheme } from '../theme';
import { configurerNotifications } from '../utils/notifications';
import { installerJournal } from '../services/journal';
import GardeErreur from '../components/garde-erreur';
// Sur le web : les fenêtres Alert.alert passent par les fenêtres du navigateur
import '../utils/alerte-web';

SplashScreen.preventAutoHideAsync();

// Largeur maximale de l'app dans un navigateur d'ordinateur (taille d'un grand téléphone)
const LARGEUR_MAX_WEB = 560;

export default function RootLayout() {
    // Réglage des notifications locales, une seule fois au démarrage
    useEffect(() => {
        configurerNotifications();
        // Journal des bugs : tout plantage est envoyé au serveur
        installerJournal();
    }, []);

    return (
        <AppThemeProvider>
            {/* Si un écran plante : bug enregistré + message propre */}
            <GardeErreur>
                <Navigation />
            </GardeErreur>
        </AppThemeProvider>
    );
}

function Navigation() {
    const { isDark, colors } = useTheme();
    // Écran plus large qu'un téléphone (ordinateur) : l'app est centrée avec un fin contour
    const { width } = useWindowDimensions();
    const grandEcran = Platform.OS === 'web' && width > LARGEUR_MAX_WEB;

    const [policesChargees] = useFonts({
        Inter_400Regular,
        Inter_500Medium,
        Inter_600SemiBold,
        Inter_700Bold,
        Poppins_600SemiBold,
        Poppins_700Bold,
    });

    // Polices prêtes : on cache l'écran de démarrage natif, notre écran de chargement prend le relais
    useEffect(() => {
        if (policesChargees) SplashScreen.hideAsync();
    }, [policesChargees]);

    // On attend que les polices soient prêtes avant d'afficher l'app
    if (!policesChargees) return null;

    return (
        <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
            <StatusBar style={isDark ? 'light' : 'dark'} />
            {/* Sur ordinateur (site web), l'app garde une largeur de téléphone, centrée,
                au lieu de s'étirer sur tout l'écran */}
            <KeyboardAvoidingView
                style={{ flex: 1, backgroundColor: colors.fond }}
                // Android : l'app rétrécit quand le clavier s'ouvre, sinon il cache le champ qu'on remplit.
                // (iPhone : chaque écran le gère déjà ; web : le navigateur s'en occupe)
                behavior="padding"
                enabled={Platform.OS === 'android'}
            >
                <View
                    style={
                        grandEcran
                            ? {
                                  flex: 1,
                                  width: '100%',
                                  maxWidth: LARGEUR_MAX_WEB,
                                  alignSelf: 'center',
                                  borderLeftWidth: 1,
                                  borderRightWidth: 1,
                                  borderColor: colors.bordure,
                              }
                            : { flex: 1 }
                    }
                >
                    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.fond } }} />
                </View>
            </KeyboardAvoidingView>
        </ThemeProvider>
    );
}