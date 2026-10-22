import { useMemo, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    ScrollView,
    TouchableOpacity,
    Keyboard,
    TouchableWithoutFeedback,
    StyleSheet,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../components/avatar';
import Bouton from '../components/bouton';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';

// Libellé affiché selon la note choisie
const LIBELLES = { 1: 'Décevant', 2: 'Moyen', 3: 'Correct', 4: 'Très bon travail !', 5: 'Excellent !' };
const MAX_CARACTERES = 300;

// Étoile Feather dessinée en SVG pour pouvoir la remplir
function Etoile({ pleine, couleurVide, taille = 40 }) {
    return (
        <Svg width={taille} height={taille} viewBox="0 0 24 24">
            <Path
                d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                stroke={pleine ? JOUR.terracotta : couleurVide}
                fill={pleine ? JOUR.terracotta : 'none'}
                strokeWidth={1.6}
                strokeLinejoin="round"
            />
        </Svg>
    );
}

// Évaluation du bricoleur par le client, à la fin de la mission
export default function EvaluationScreen({ missionId, nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    const { trouverMission, laisserAvis } = useMissions();
    const [note, setNote] = useState(0);
    const [commentaire, setCommentaire] = useState('');
    const mission = trouverMission(missionId);
    const nom = mission?.bricoleurAccepte?.nom ?? 'Le bricoleur';

    // Choix de la note : vibration de sélection
    const choisirNote = (valeur) => {
        Haptics.selectionAsync();
        setNote(valeur);
    };

    // Envoi : l'avis du client est enregistré sur la mission, puis retour à l'accueil
    const envoyer = () => {
        laisserAvis(missionId, { note, commentaire: commentaire.trim() }, 'client');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        nav.retourAccueil();
    };

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingTop: insets.top + 24, paddingHorizontal: 16, paddingBottom: 32 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
        >
            {/* Toucher en dehors du champ ferme le clavier */}
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                <View>
                    <Text style={styles.titre}>Noter le bricoleur</Text>

                    {/* Bricoleur évalué */}
                    <View style={styles.personne}>
                        <Avatar nom={nom} taille={80} />
                        <Text style={styles.nom}>{nom}</Text>
                    </View>

                    {/* 5 étoiles cliquables */}
                    <View style={styles.etoiles}>
                        {[1, 2, 3, 4, 5].map((valeur) => (
                            <TouchableOpacity key={valeur} onPress={() => choisirNote(valeur)} hitSlop={4}>
                                <Etoile pleine={valeur <= note} couleurVide={colors.texteDiscret} />
                            </TouchableOpacity>
                        ))}
                    </View>
                    <Text style={styles.libelle}>{LIBELLES[note] ?? ' '}</Text>

                    {/* Commentaire optionnel */}
                    <TextInput
                        style={styles.champ}
                        value={commentaire}
                        onChangeText={setCommentaire}
                        placeholder="Votre avis (optionnel)…"
                        placeholderTextColor={colors.texteDiscret}
                        multiline
                        maxLength={MAX_CARACTERES}
                    />
                    <Text style={styles.compteur}>
                        {commentaire.length}/{MAX_CARACTERES}
                    </Text>

                    <Bouton titre="Envoyer" onPress={envoyer} desactive={note === 0} style={styles.bouton} />

                    {/* Passer sans laisser d'avis */}
                    <TouchableOpacity onPress={nav.retourAccueil} style={styles.passerZone}>
                        <Text style={styles.passer}>Passer</Text>
                    </TouchableOpacity>
                </View>
            </TouchableWithoutFeedback>
        </ScrollView>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    titre: { ...TYPO.h1, color: colors.texte, textAlign: 'center' },
    personne: { alignItems: 'center', marginTop: 24, gap: 12 },
    nom: { ...TYPO.h3, color: colors.texte },
    etoiles: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 24 },
    libelle: { ...TYPO.texte, fontFamily: FONTS.semi, color: JOUR.terracotta, textAlign: 'center', marginTop: 12 },
    champ: {
        minHeight: 110,
        textAlignVertical: 'top',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 10,
        padding: 16,
        marginTop: 24,
        ...TYPO.texte,
        color: colors.texte,
    },
    compteur: { ...TYPO.petit, color: colors.texteDiscret, textAlign: 'right', marginTop: 4 },
    bouton: { marginTop: 16 },
    passerZone: { alignSelf: 'center', marginTop: 16, padding: 4 },
    passer: { ...TYPO.texte, fontFamily: FONTS.semi, color: colors.texteSecondaire },
});
