import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from '../components/bouton';
import EnTete from '../components/en-tete';
import { ListeFaq } from '../components/faq';
import { JOUR, TYPO, useTheme } from '../theme';

// Aide et support : les questions fréquentes d'abord, puis le support si la réponse n'y est pas
export default function AideScreen({ nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
        >
            <EnTete titre="Aide et support" onBack={nav.retour} />
            <ListeFaq />
            <View style={styles.contact}>
                <Feather name="message-square" size={22} color={JOUR.terracotta} />
                <Text style={styles.titre}>Tu n’as pas trouvé ta réponse ?</Text>
                <Text style={styles.texte}>Écris à l’équipe Brico Loc. La réponse arrive ici, dans l’app.</Text>
                <Bouton titre="Contacter le support" icone="send" onPress={() => nav.ouvrir('support')} style={styles.bouton} />
            </View>
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.fond },
        contact: { marginTop: 24, padding: 16, borderRadius: 14, backgroundColor: colors.terracottaPale, alignItems: 'center', gap: 6 },
        titre: { ...TYPO.h3, color: colors.texte, textAlign: 'center' },
        texte: { ...TYPO.texte, color: colors.texteSecondaire, textAlign: 'center' },
        bouton: { marginTop: 10 },
    });
