import { View, Text, StyleSheet } from 'react-native';
import Etoile from './etoile';
import { TYPO, useTheme } from '../theme';
import { formaterNote } from '../utils/activite';

// Note du client donnée par les bricoleurs (« ★ 4,8 (3 avis) »), ou « Nouveau client » sans avis.
// Aide le bricoleur à décider avant de candidater.
export default function NoteClient({ client }) {
    const { colors } = useTheme();
    // Information absente (ancienne version du serveur) : on n'affiche rien
    if (client?.nbAvis == null) return null;
    if (!client.nbAvis || client.note == null) {
        return <Text style={[styles.texte, { color: colors.texteDiscret }]}>Nouveau client</Text>;
    }
    return (
        <View style={styles.ligne}>
            <Etoile pleine taille={13} />
            <Text style={[styles.texte, { color: colors.texteSecondaire }]}>
                {formaterNote(client.note)} ({client.nbAvis} avis)
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    ligne: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    texte: TYPO.petit,
});
