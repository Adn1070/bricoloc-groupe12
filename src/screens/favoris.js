import { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../components/avatar';
import EnTete from '../components/en-tete';
import { JOUR, TYPO, useTheme } from '../theme';
import { useUtilisateur } from '../utilisateur';
import { favorisApi } from '../services/api';

// Mes bricoleurs favoris (ajoutés depuis leur profil avec le cœur)
export default function FavorisScreen({ nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { jeton } = useUtilisateur();
    const [favoris, setFavoris] = useState(null);
    const [erreur, setErreur] = useState(null);

    useEffect(() => {
        let actif = true;
        favorisApi(jeton)
            .then((liste) => actif && setFavoris(liste))
            .catch((e) => actif && setErreur(e.message));
        return () => {
            actif = false;
        };
    }, [jeton]);

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 40 }}
        >
            <EnTete titre="Mes bricoleurs favoris" onBack={nav.retour} />
            {!favoris && !erreur && <ActivityIndicator color={JOUR.terracotta} style={{ marginTop: 40 }} />}
            {erreur && <Text style={styles.erreur}>{erreur}</Text>}
            {favoris?.length === 0 && (
                <View style={styles.vide}>
                    <Feather name="heart" size={28} color={colors.placeholderIcone} />
                    <Text style={styles.videTexte}>
                        {"Aucun favori pour l'instant. Ouvre le profil d'un bricoleur et touche « Ajouter aux favoris »."}
                    </Text>
                </View>
            )}
            {favoris?.map((b) => (
                <TouchableOpacity
                    key={b.idServeur}
                    style={styles.ligne}
                    onPress={() => nav.ouvrir('profil-public', { utilisateurId: b.idServeur, nom: b.nom })}
                    activeOpacity={0.85}
                >
                    <Avatar nom={b.nom} photo={b.photo} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.nom}>{b.nom}</Text>
                        <Text style={styles.discret}>
                            {b.nbAvis > 0 && b.note != null ? `★ ${b.note.toFixed(1).replace('.', ',')} (${b.nbAvis} avis)` : 'Nouveau'}
                            {b.quartier ? ` · ${b.quartier}` : ''}
                        </Text>
                    </View>
                    <Feather name="chevron-right" size={20} color={colors.texteDiscret} />
                </TouchableOpacity>
            ))}
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.fond },
        ligne: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            padding: 12,
            marginBottom: 10,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.bordure,
            backgroundColor: colors.surface,
        },
        nom: { ...TYPO.h3, color: colors.texte },
        discret: { ...TYPO.petit, color: colors.texteDiscret, marginTop: 2 },
        vide: { alignItems: 'center', gap: 10, paddingVertical: 30 },
        videTexte: { ...TYPO.texte, color: colors.texteSecondaire, textAlign: 'center' },
        erreur: { ...TYPO.petit, color: JOUR.rouge },
    });
