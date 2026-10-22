import { useMemo } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import EnTete from '../components/en-tete';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { formaterDate, paiementsRecus } from '../utils/activite';
import { formaterPrix } from '../utils/prix';

// Liste simple des paiements reçus : mission, date et montant net
export default function PaiementsScreen({ nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { missions } = useMissions();
    const paiements = paiementsRecus(missions);
    const total = paiements.reduce((somme, p) => somme + p.net, 0);

    return (
        <FlatList
            style={styles.container}
            contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
            data={paiements}
            keyExtractor={(p) => p.id}
            ListHeaderComponent={
                <View>
                    <EnTete titre="Mes paiements" onBack={nav.retour} />
                    {/* Total des gains */}
                    {paiements.length > 0 && (
                        <View style={styles.total}>
                            <Text style={styles.totalLabel}>Total reçu</Text>
                            <Text style={styles.totalMontant}>{formaterPrix(total)}</Text>
                        </View>
                    )}
                </View>
            }
            renderItem={({ item, index }) => (
                // Une ligne : icône, mission, date et montant net
                <View style={[styles.ligne, index > 0 && styles.ligneBordure]}>
                    <View style={styles.icone}>
                        <Feather name="arrow-down-left" size={16} color={JOUR.vert} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.titre} numberOfLines={1}>{item.titre}</Text>
                        <Text style={styles.petit}>{formaterDate(item.date)}</Text>
                    </View>
                    <Text style={styles.montant}>+{formaterPrix(item.net)}</Text>
                </View>
            )}
            ListEmptyComponent={
                // Aucun paiement
                <View style={styles.vide}>
                    <Feather name="credit-card" size={30} color={colors.texteDiscret} />
                    <Text style={styles.videTexte}>Tes paiements apparaîtront ici.</Text>
                </View>
            }
            showsVerticalScrollIndicator={false}
        />
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    total: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 14,
        padding: 16,
        marginBottom: 16,
    },
    totalLabel: { ...TYPO.petit, color: colors.texteDiscret },
    totalMontant: { fontFamily: FONTS.bold, fontSize: 24, color: colors.texte, marginTop: 4 },
    ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
    ligneBordure: { borderTopWidth: 1, borderTopColor: colors.bordure },
    icone: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.vertPale,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titre: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texte },
    petit: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 2 },
    montant: { fontFamily: FONTS.bold, fontSize: 15, color: JOUR.vert },
    vide: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 48 },
    videTexte: { ...TYPO.texte, color: colors.texteSecondaire },
});
