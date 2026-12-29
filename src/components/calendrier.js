import { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { BLANC, FONTS, JOUR, TYPO, useTheme } from '../theme';

const NOMS_MOIS = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];
const INITIALES_JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']; // semaine qui commence le lundi
const HEURES = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const JOURS_MAX = 60; // on peut se proposer jusqu'à 2 mois à l'avance

// Minuit d'une date (pour comparer des jours sans tenir compte de l'heure)
function minuit(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
}

// Cases du mois : null pour les cases vides avant le 1er (alignement lundi -> dimanche)
function casesDuMois(annee, mois) {
    const decalage = (new Date(annee, mois, 1).getDay() + 6) % 7; // lundi = 0
    const nbJours = new Date(annee, mois + 1, 0).getDate();
    const cases = Array(decalage).fill(null);
    for (let j = 1; j <= nbJours; j += 1) cases.push(new Date(annee, mois, j));
    return cases;
}

// Calendrier de disponibilité : un jour dans la grille du mois, puis une heure.
// valeur : Date choisie (ou null) ; onChange(Date | null) appelé à chaque choix
export default function Calendrier({ valeur, onChange }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);

    const aujourdhui = minuit(new Date());
    const limite = new Date(aujourdhui.getTime() + JOURS_MAX * 86400000);
    const [jour, setJour] = useState(valeur ? minuit(valeur) : null);
    const [heure, setHeure] = useState(valeur ? valeur.getHours() : null);
    // Mois affiché : celui du jour choisi, sinon le mois en cours
    const [moisAffiche, setMoisAffiche] = useState(() => {
        const base = valeur ?? new Date();
        return new Date(base.getFullYear(), base.getMonth(), 1);
    });

    const annee = moisAffiche.getFullYear();
    const mois = moisAffiche.getMonth();
    const cases = casesDuMois(annee, mois);
    const premierMois = annee === aujourdhui.getFullYear() && mois === aujourdhui.getMonth();
    const dernierMois = new Date(annee, mois + 1, 1) > limite;

    // Une heure déjà passée aujourd'hui n'est pas proposée
    const heurePassee = (h) =>
        jour && jour.getTime() === aujourdhui.getTime() && h <= new Date().getHours();

    // Envoie la date complète quand le jour ET l'heure sont choisis
    const transmettre = (j, h) => {
        if (j && h != null && !(j.getTime() === aujourdhui.getTime() && h <= new Date().getHours())) {
            const d = new Date(j);
            d.setHours(h, 0, 0, 0);
            onChange(d);
        } else {
            onChange(null);
        }
    };

    const choisirJour = (d) => {
        Haptics.selectionAsync();
        setJour(d);
        // L'heure choisie n'est plus possible ce jour-là (déjà passée) : on la retire
        const h = d.getTime() === aujourdhui.getTime() && heure != null && heure <= new Date().getHours() ? null : heure;
        setHeure(h);
        transmettre(d, h);
    };

    const choisirHeure = (h) => {
        Haptics.selectionAsync();
        setHeure(h);
        transmettre(jour, h);
    };

    const changerMois = (ecart) => {
        Haptics.selectionAsync();
        setMoisAffiche(new Date(annee, mois + ecart, 1));
    };

    return (
        <View>
            <View style={styles.carte}>
                {/* Mois affiché et flèches */}
                <View style={styles.entete}>
                    <TouchableOpacity
                        onPress={() => changerMois(-1)}
                        disabled={premierMois}
                        style={[styles.fleche, premierMois && styles.inactif]}
                        accessibilityLabel="Mois précédent"
                    >
                        <Feather name="chevron-left" size={20} color={colors.texte} />
                    </TouchableOpacity>
                    <Text style={styles.mois}>
                        {NOMS_MOIS[mois]} {annee}
                    </Text>
                    <TouchableOpacity
                        onPress={() => changerMois(1)}
                        disabled={dernierMois}
                        style={[styles.fleche, dernierMois && styles.inactif]}
                        accessibilityLabel="Mois suivant"
                    >
                        <Feather name="chevron-right" size={20} color={colors.texte} />
                    </TouchableOpacity>
                </View>

                {/* Initiales des jours */}
                <View style={styles.ligne}>
                    {INITIALES_JOURS.map((l, i) => (
                        <Text key={i} style={[styles.case, styles.initiale]}>
                            {l}
                        </Text>
                    ))}
                </View>

                {/* Grille des jours */}
                <View style={styles.ligne}>
                    {cases.map((d, i) => {
                        if (!d) return <View key={`vide-${i}`} style={styles.case} />;
                        const horsPeriode = d < aujourdhui || d > limite;
                        const choisi = jour && d.getTime() === jour.getTime();
                        const estAujourdhui = d.getTime() === aujourdhui.getTime();
                        return (
                            <TouchableOpacity
                                key={d.getTime()}
                                style={styles.case}
                                onPress={() => choisirJour(d)}
                                disabled={horsPeriode}
                                activeOpacity={0.7}
                            >
                                <View
                                    style={[
                                        styles.rond,
                                        estAujourdhui && styles.rondAujourdhui,
                                        choisi && styles.rondChoisi,
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.numero,
                                            horsPeriode && styles.numeroInactif,
                                            choisi && styles.numeroChoisi,
                                        ]}
                                    >
                                        {d.getDate()}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>

            {/* Heures, une fois le jour choisi */}
            {jour && (
                <>
                    <Text style={styles.label}>À partir de</Text>
                    <View style={styles.heures}>
                        {HEURES.map((h) => {
                            const passee = heurePassee(h);
                            const actif = heure === h && !passee;
                            return (
                                <TouchableOpacity
                                    key={h}
                                    style={[styles.heure, actif && styles.heureActive, passee && styles.inactif]}
                                    onPress={() => choisirHeure(h)}
                                    disabled={passee}
                                    activeOpacity={0.85}
                                >
                                    <Text style={[styles.heureTexte, actif && { color: BLANC }]}>{h}h</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </>
            )}
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
        carte: {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.bordure,
            borderRadius: 12,
            padding: 12,
        },
        entete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
        fleche: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
        inactif: { opacity: 0.3 },
        mois: { fontFamily: FONTS.titreSemi, fontSize: 16, color: colors.texte },
        ligne: { flexDirection: 'row', flexWrap: 'wrap' },
        // 14,28 % et pas 100/7 : sur Android, l'arrondi au pixel faisait passer le dimanche à la ligne
        case: { width: '14.28%', alignItems: 'center', justifyContent: 'center', paddingVertical: 3 },
        initiale: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteDiscret, textAlign: 'center' },
        // Bordure transparente : sans elle, le jour choisi devenait carré sur Android
        rond: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
        rondAujourdhui: { borderColor: JOUR.terracotta },
        rondChoisi: { backgroundColor: JOUR.terracotta, borderColor: JOUR.terracotta },
        numero: { ...TYPO.texte, fontFamily: FONTS.medium, color: colors.texte },
        numeroInactif: { color: colors.texteDiscret, opacity: 0.4 },
        numeroChoisi: { color: BLANC, fontFamily: FONTS.bold },
        label: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texteSecondaire, marginBottom: 8, marginTop: 14 },
        heures: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
        heure: {
            minWidth: 58,
            alignItems: 'center',
            paddingVertical: 10,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: colors.bordure,
            backgroundColor: colors.surface,
        },
        heureActive: { backgroundColor: JOUR.terracotta, borderColor: JOUR.terracotta },
        heureTexte: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texte },
    });
