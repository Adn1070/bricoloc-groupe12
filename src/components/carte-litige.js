import { useMemo } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { libelleMotif, litigeOuvert } from '../data/missions';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';

// Résumé d'un problème signalé : version du client, version du bricoleur, puis décision de l'équipe
export default function CarteLitige({ mission, modeClient }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const { litige } = mission;
    if (!litige) return null;

    const ouvert = litigeOuvert(mission);
    const paye = litige.statut === 'paye';
    const resultat = paye
        ? modeClient ? 'Le bricoleur a été payé.' : 'Tu as été payé.'
        : modeClient ? "L'argent t'a été rendu." : 'Le client a été remboursé.';

    return (
        <View style={[styles.carte, { borderColor: ouvert ? JOUR.rouge : colors.bordure }]}>
            <View style={styles.titreLigne}>
                <Feather
                    name={ouvert ? 'alert-triangle' : 'check-circle'}
                    size={18}
                    color={ouvert ? JOUR.rouge : JOUR.vert}
                />
                <Text style={styles.titre}>{ouvert ? 'Problème signalé' : 'Litige terminé'}</Text>
            </View>

            <Text style={styles.qui}>{modeClient ? 'Ta version' : 'Version du client'}</Text>
            <Text style={styles.motif}>{libelleMotif(litige.motif)}</Text>
            <Text style={styles.texte}>{litige.description}</Text>
            {litige.photo && <Image source={{ uri: litige.photo }} style={styles.photo} accessibilityLabel="Photo du problème" />}

            <Text style={styles.qui}>{modeClient ? 'Version du bricoleur' : 'Ta version'}</Text>
            <Text style={styles.texte}>{litige.reponse ?? 'Pas encore de réponse'}</Text>

            {!ouvert && (
                <>
                    <Text style={styles.qui}>Décision</Text>
                    <Text style={styles.motif}>{resultat}</Text>
                    {litige.decision && <Text style={styles.texte}>{litige.decision}</Text>}
                </>
            )}
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    carte: { marginTop: 20, padding: 16, borderRadius: 14, borderWidth: 1, backgroundColor: colors.surface },
    titreLigne: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    titre: { ...TYPO.h3, color: colors.texte },
    qui: { ...TYPO.petit, color: colors.texteSecondaire, marginTop: 12 },
    motif: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texte, marginTop: 2 },
    texte: { ...TYPO.texte, lineHeight: 20, color: colors.texte, marginTop: 2 },
    photo: { width: '100%', height: 180, borderRadius: 10, marginTop: 8 },
});
