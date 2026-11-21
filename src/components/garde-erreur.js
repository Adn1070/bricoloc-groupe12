import { Component } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { journaliser } from '../services/journal';

// Filet de sécurité : si un écran plante, on enregistre le bug
// et on affiche un message propre au lieu d'une page blanche.
export default class GardeErreur extends Component {
    state = { erreur: null };

    static getDerivedStateFromError(erreur) {
        return { erreur };
    }

    componentDidCatch(erreur, infos) {
        journaliser('plantage', erreur?.message, `${erreur?.stack ?? ''}\n${infos?.componentStack ?? ''}`);
    }

    render() {
        if (!this.state.erreur) return this.props.children;
        return (
            <View style={styles.fond}>
                <Text style={styles.titre}>Oups, un problème est survenu</Text>
                <Text style={styles.texte}>Le bug a été enregistré pour être corrigé.</Text>
                <TouchableOpacity style={styles.bouton} onPress={() => this.setState({ erreur: null })}>
                    <Text style={styles.boutonTexte}>Réessayer</Text>
                </TouchableOpacity>
            </View>
        );
    }
}

const styles = StyleSheet.create({
    fond: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: '#F4F1EC' },
    titre: { fontSize: 20, fontWeight: '700', color: '#2B3A42', marginBottom: 8, textAlign: 'center' },
    texte: { fontSize: 14, color: '#5A6870', marginBottom: 24, textAlign: 'center' },
    bouton: { backgroundColor: '#E07A3E', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 32 },
    boutonTexte: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
