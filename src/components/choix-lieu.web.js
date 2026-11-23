import { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import Bouton from './bouton';
import MapView from './carte';
import { QUARTIERS } from '../data/quartiers';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';

// Version web du choix de lieu : la carte native n'existe pas dans un navigateur.
// On choisit son quartier dans la liste (ou « Ma position » via le navigateur), avec un aperçu de carte.
// Même fonctionnement que la version téléphone : onConfirm({ quartier, latitude, longitude })
export default function ChoixLieu({ visible, onClose, onConfirm, positionInitiale }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const [choix, setChoix] = useState(null);

    const zone = choix ?? (positionInitiale ? { quartier: null, ...positionInitiale } : { quartier: 'Bruxelles', ...QUARTIERS.Bruxelles });

    // Position du navigateur (il demande l'autorisation)
    const maPosition = async () => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') return;
            const { coords } = await Location.getCurrentPositionAsync({});
            setChoix({ quartier: 'Ma position', latitude: coords.latitude, longitude: coords.longitude });
        } catch (erreur) {
            console.log('Position indisponible :', erreur);
        }
    };

    const confirmer = () => {
        onConfirm({
            quartier: zone.quartier && zone.quartier !== 'Ma position' ? zone.quartier : 'Bruxelles',
            latitude: zone.latitude,
            longitude: zone.longitude,
        });
        setChoix(null);
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <View style={styles.container}>
                <View style={styles.entete}>
                    <TouchableOpacity style={styles.boutonRond} onPress={onClose} accessibilityLabel="Fermer">
                        <Feather name="x" size={20} color={colors.texte} />
                    </TouchableOpacity>
                    <Text style={styles.titre}>Choisir le quartier</Text>
                </View>

                {/* Aperçu de la zone choisie */}
                <MapView
                    style={styles.carte}
                    initialRegion={{ latitude: zone.latitude, longitude: zone.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }}
                />

                <ScrollView contentContainerStyle={styles.liste}>
                    <TouchableOpacity style={styles.puce} onPress={maPosition}>
                        <Feather name="crosshair" size={14} color={JOUR.terracotta} />
                        <Text style={styles.puceTexte}>Ma position</Text>
                    </TouchableOpacity>
                    {Object.keys(QUARTIERS).map((nom) => {
                        const actif = zone.quartier === nom;
                        return (
                            <TouchableOpacity
                                key={nom}
                                style={[styles.puce, actif && styles.puceActive]}
                                onPress={() => setChoix({ quartier: nom, ...QUARTIERS[nom] })}
                            >
                                <Text style={[styles.puceTexte, actif && { color: BLANC }]}>{nom}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                <View style={styles.bas}>
                    <Bouton titre="Confirmer cet emplacement" onPress={confirmer} />
                </View>
            </View>
        </Modal>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.fond },
        entete: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
        boutonRond: {
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.bordure,
            alignItems: 'center',
            justifyContent: 'center',
        },
        titre: { ...TYPO.h2, fontFamily: FONTS.titreSemi, color: colors.texte },
        carte: { height: 220, marginHorizontal: 16, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.bordure },
        liste: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 16 },
        puce: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingVertical: 9,
            paddingHorizontal: 14,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: colors.bordure,
            backgroundColor: colors.surface,
        },
        puceActive: { backgroundColor: JOUR.terracotta, borderColor: JOUR.terracotta },
        puceTexte: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texte },
        bas: { padding: 16, borderTopWidth: 1, borderTopColor: colors.bordure },
    });
