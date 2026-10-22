import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import {
    useFonts,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { AnimatedSplashOverlay } from '../components/animated-icon';
import { AppThemeProvider, useTheme } from '../theme';
import { configurerNotifications } from '../utils/notifications';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
    // Réglage des notifications locales, une seule fois au démarrage
    useEffect(() => {
        configurerNotifications();
    }, []);

    return (
        <AppThemeProvider>
            <Navigation />
        </AppThemeProvider>
    );
}

function Navigation() {
    const { isDark, colors } = useTheme();

    const [policesChargees] = useFonts({
        PlusJakartaSans_400Regular,
        PlusJakartaSans_500Medium,
        PlusJakartaSans_600SemiBold,
        PlusJakartaSans_700Bold,
        PlusJakartaSans_800ExtraBold,
    });

    // On attend que la police soit prête avant d'afficher l'app
    if (!policesChargees) return null;

    return (
        <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
            <StatusBar style={isDark ? 'light' : 'dark'} />
            <AnimatedSplashOverlay />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.fond } }} />
        </ThemeProvider>
    );
}