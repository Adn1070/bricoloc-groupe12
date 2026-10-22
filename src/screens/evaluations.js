import { useMemo } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../components/avatar';
import EnTete from '../components/en-tete';
import Etoile from '../components/etoile';
import { JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { avisRecus, formaterDate } from '../utils/activite';

// Liste des avis reçus (depuis le profil ou l'écran "Avis du client")
export default function EvaluationsScreen({ nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { missions } = useMissions();
    const avis = avisRecus(missions);

    // Un avis : auteur, étoiles, commentaire, mission et date
    const renderItem = ({ item }) => (
        <View style={styles.carte}>
            <View style={styles.haut}>
                <Avatar nom={item.auteur} taille={40} />
                <View style={{ flex: 1 }}>
                    <Text style={styles.auteur}>{item.auteur}</Text>
                    <View style={styles.etoiles}>
                        {[1, 2, 3, 4, 5].map((v) => (
                            <Etoile key={v} pleine={v <= item.note} couleurVide={colors.texteDiscret} taille={14} />
                        ))}
                    </View>
                </View>
            </View>
            {item.commentaire ? <Text style={styles.commentaire}>« {item.commentaire} »</Text> : null}
            <Text style={styles.petit}>
                {formaterDate(item.date)} · {item.titre}
            </Text>
        </View>
    );

    return (
        <FlatList
            style={styles.container}
            contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
            data={avis}
            keyExtractor={(a) => a.id}
            renderItem={renderItem}
            ListHeaderComponent={<EnTete titre="Mes évaluations" onBack={nav.retour} />}
            ListEmptyComponent={
                // Aucun avis reçu
                <View style={styles.vide}>
                    <View style={styles.videIcone}>
                        <Feather name="star" size={26} color={JOUR.terracotta} />
                    </View>
                    <Text style={styles.videTexte}>Tes évaluations apparaîtront ici.</Text>
                </View>
            }
            showsVerticalScrollIndicator={false}
        />
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    carte: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 14,
        padding: 12,
        marginBottom: 12,
        gap: 8,
    },
    haut: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    auteur: { ...TYPO.h3, color: colors.texte },
    etoiles: { flexDirection: 'row', gap: 2, marginTop: 2 },
    commentaire: { ...TYPO.texte, lineHeight: 20, color: colors.texte },
    petit: { ...TYPO.petit, color: colors.texteDiscret },
    vide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 48 },
    videIcone: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: colors.terracottaPale,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    videTexte: { ...TYPO.texte, color: colors.texteSecondaire, textAlign: 'center' },
});
