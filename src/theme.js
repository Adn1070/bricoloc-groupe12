import { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

// Couleurs fixes (texte blanc sur terracotta, boutons ronds posés sur les photos)
export const BLANC = '#ffffff';
export const ARDOISE = '#2B3A42';

export const JOUR = {
    fond: '#F4F1EC',
    surface: '#ffffff',
    texte: '#2B3A42',
    texteSecondaire: '#4e5e67',
    texteDiscret: '#8d99a1',
    bordure: '#e7e1d8',
    inputFond: '#F4F1EC',
    placeholder: '#e9e3d9',
    placeholderIcone: '#b7afa2',
    navInactif: '#9aa5ab',
    terracotta: '#E07A3E',
    terracottaPale: '#FBEDE3',
    terracottaTexte: '#C25F22',
    vert: '#5B8C5A',
    vertPale: '#E3EEE2', // fond des cercles et lignes de succès
    bleuCoche: '#2F6690', // coches de lecture du chat
    rouge: '#D9534F',
    boutonFond: '#2B3A42',
    boutonTexte: '#ffffff',
    ombre: '#2B3A42',
};

export const NUIT = {
    ...JOUR,
    fond: '#12181C',
    surface: '#1C262C',
    texte: '#F2EEE8',
    texteSecondaire: '#B5C0C6',
    texteDiscret: '#7F8D95',
    bordure: '#2E3B43',
    inputFond: '#12181C',
    placeholder: '#26323A',
    placeholderIcone: '#52626B',
    navInactif: '#6F7E86',
    terracottaPale: '#3A2A20',
    terracottaTexte: '#F0A070',
    rouge: '#E5706C',
    vertPale: '#1F3322',
    bleuCoche: '#7FB2DD',
    boutonFond: '#F2EEE8',
    boutonTexte: '#12181C',
    ombre: '#000000',
};

const ThemeContext = createContext({ isDark: false, colors: JOUR, basculer: () => {} });

// Suit le thème du téléphone, jusqu'à ce que l'utilisateur force jour ou nuit
export function AppThemeProvider({ children }) {
    const schemaSysteme = useColorScheme();
    const [choix, setChoix] = useState(null); // null = suit le système
    const isDark = choix ?? schemaSysteme === 'dark';

    const valeur = useMemo(
        () => ({
            isDark,
            colors: isDark ? NUIT : JOUR,
            basculer: () => setChoix(!isDark),
        }),
        [isDark]
    );

    return <ThemeContext.Provider value={valeur}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
    return useContext(ThemeContext);
}

// Polices du design system : Inter pour le texte, Poppins pour les titres
// (les anciennes clés sont gardées pour ne rien casser)
export const FONTS = {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semi: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
    extra: 'Poppins_700Bold',
    titre: 'Poppins_700Bold',
    titreSemi: 'Poppins_600SemiBold',
};

// Échelle typographique du design system (la couleur vient toujours de colors)
export const TYPO = {
    h1: { fontFamily: 'Poppins_700Bold', fontSize: 22 },
    h2: { fontFamily: 'Poppins_600SemiBold', fontSize: 18 },
    h3: { fontFamily: 'Poppins_600SemiBold', fontSize: 16 },
    texte: { fontFamily: 'Inter_400Regular', fontSize: 14 },
    petit: { fontFamily: 'Inter_400Regular', fontSize: 12 },
    bouton: { fontFamily: 'Inter_700Bold', fontSize: 15 },
};

// Couleurs des badges de statut (identiques en jour et en nuit)
export const STATUTS_COULEURS = {
    publiee: { fond: '#E4E1DC', texte: '#4E5E67' },
    en_candidature: { fond: '#FBE3D2', texte: '#C25F22' },
    acceptee: { fond: '#DCE9F5', texte: '#2F6690' },
    en_cours: { fond: '#2B3A42', texte: '#ffffff' },
    terminee: { fond: '#5B8C5A', texte: '#ffffff' },
    annulee: { fond: '#F8D7D6', texte: '#B23B37' },
    refusee: { fond: '#F8D7D6', texte: '#B23B37' },
};

// "Sofia B." -> "SB"
export function initiales(nom = '') {
    return nom
        .split(' ')
        .filter(Boolean)
        .map((mot) => mot[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}