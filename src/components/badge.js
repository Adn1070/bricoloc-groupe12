import { View, Text, StyleSheet } from 'react-native';
import { STATUT_LABELS } from '../data/missions';
import { FONTS, STATUTS_COULEURS, TYPO } from '../theme';

// Petite étiquette de statut : <Badge statut="en_cours" /> ou <Badge texte="..." fond="..." couleur="..." />
export default function Badge({ statut, texte, fond, couleur, style }) {
    const couleurs = STATUTS_COULEURS[statut] || STATUTS_COULEURS.publiee;
    return (
        <View style={[styles.badge, { backgroundColor: fond ?? couleurs.fond }, style]}>
            <Text style={[styles.texte, { color: couleur ?? couleurs.texte }]}>
                {texte ?? STATUT_LABELS[statut] ?? statut}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: {
        alignSelf: 'flex-start',
        borderRadius: 8,
        paddingVertical: 4,
        paddingHorizontal: 10,
    },
    texte: { ...TYPO.petit, fontFamily: FONTS.semi },
});
