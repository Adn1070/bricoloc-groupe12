import { ActivityIndicator, Text, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from './bouton';
import EnTete from './en-tete';
import { JOUR, TYPO, useTheme } from '../theme';

// Écran affiché quand une mission (ou une conversation) n'est pas (encore) chargée,
// par exemple en ouvrant une notification : jamais d'écran blanc sans bouton retour.
// chargement = true : roue d'attente (la synchro va bientôt l'apporter)
export default function Introuvable({ titre = 'Mission introuvable', texte, chargement = false, onBack }) {
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    return (
        <View style={[styles.container, { backgroundColor: colors.fond, paddingTop: insets.top + 12 }]}>
            <EnTete titre="" onBack={onBack} />
            <View style={styles.centre}>
                {chargement ? (
                    <ActivityIndicator size="large" color={JOUR.terracotta} />
                ) : (
                    <Feather name="search" size={40} color={colors.placeholderIcone} />
                )}
                <Text style={[styles.titre, { color: colors.texte }]}>{chargement ? 'Chargement…' : titre}</Text>
                {!chargement && (
                    <Text style={[styles.texte, { color: colors.texteSecondaire }]}>
                        {texte ?? 'Elle a peut-être été annulée ou n’est plus disponible.'}
                    </Text>
                )}
            </View>
            {!chargement && <Bouton titre="Retour" variante="secondaire" onPress={onBack} />}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 16, paddingBottom: 24 },
    centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    titre: { ...TYPO.h2, textAlign: 'center' },
    texte: { ...TYPO.texte, textAlign: 'center' },
});
