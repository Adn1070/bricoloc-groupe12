import { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../components/avatar';
import Bouton from '../components/bouton';
import EnTete from '../components/en-tete';
import Etoile from '../components/etoile';
import { FONTS, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';

// Avis laissé par le client sur le travail du bricoleur
export default function AvisClientScreen({ missionId, nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { trouverMission } = useMissions();
    const mission = trouverMission(missionId);
    const avis = mission?.avisClient;
    if (!mission || !avis) return null;

    // Date de l'avis en toutes lettres ("22 octobre 2026")
    const date = new Date(avis.date).toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' });

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
        >
            <EnTete titre="Avis du client" onBack={nav.retour} />

            {/* Client, étoiles et note */}
            <View style={styles.personne}>
                <Avatar nom={mission.client?.nom} taille={80} />
                <Text style={styles.nom}>{mission.client?.nom}</Text>
                <View style={styles.etoiles}>
                    {[1, 2, 3, 4, 5].map((v) => (
                        <Etoile key={v} pleine={v <= avis.note} couleurVide={colors.texteDiscret} taille={24} />
                    ))}
                    <Text style={styles.note}>{avis.note.toFixed(1).replace('.', ',')}</Text>
                </View>
            </View>

            {/* Commentaire entre guillemets, et sa date */}
            {avis.commentaire ? (
                <View style={styles.carte}>
                    <Text style={styles.commentaire}>« {avis.commentaire} »</Text>
                    <Text style={styles.date}>
                        {date} · {mission.titre}
                    </Text>
                </View>
            ) : (
                <Text style={styles.date}>{date}</Text>
            )}

            {/* En attendant l'écran des évaluations (étape 6) : retour au profil */}
            <Bouton
                titre="Voir toutes mes évaluations"
                variante="secondaire"
                onPress={() => nav.changerOnglet('profil')}
                style={styles.bouton}
            />
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    personne: { alignItems: 'center', gap: 8, marginTop: 8 },
    nom: { ...TYPO.h3, color: colors.texte },
    etoiles: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    note: { fontFamily: FONTS.bold, fontSize: 16, color: colors.texte, marginLeft: 6 },
    carte: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 14,
        padding: 16,
        marginTop: 24,
    },
    commentaire: { ...TYPO.texte, lineHeight: 22, color: colors.texte },
    date: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 8 },
    bouton: { marginTop: 24 },
});
