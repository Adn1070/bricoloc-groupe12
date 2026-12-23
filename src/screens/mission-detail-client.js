import { useMemo, useState } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../components/avatar';
import Badge from '../components/badge';
import Bouton from '../components/bouton';
import { FONTS, JOUR, TYPO, useTheme } from '../theme';
import { useMissions } from '../missions';
import { ilYA } from '../utils/dates';
import { ouvrirWhatsApp } from '../utils/whatsapp';

// Une candidature reçue : bricoleur, note, distance, message et boutons Accepter / Refuser
function CarteCandidature({ candidature, peutRepondre, onAccepter, onRefuser, onVoirProfil, onEcrire, styles, colors }) {
    const [ouvert, setOuvert] = useState(false);
    const { bricoleur } = candidature;
    const refusee = candidature.statut === 'refusee';
    const acceptee = candidature.statut === 'acceptee';

    return (
        <View style={[styles.candidature, refusee && styles.candidatureRefusee]}>
            {/* Toucher le bricoleur ouvre son profil (avis, missions réalisées, favori) */}
            <TouchableOpacity style={styles.candidatureHaut} onPress={onVoirProfil} disabled={!onVoirProfil} activeOpacity={0.7}>
                <Avatar nom={bricoleur.nom} />
                <View style={{ flex: 1 }}>
                    <Text style={styles.candidatNom}>{bricoleur.nom}</Text>
                    {/* Note, nombre d'avis et distance (ou quartier pour les vrais comptes) */}
                    <View style={styles.noteLigne}>
                        <Feather name="star" size={13} color={JOUR.terracotta} />
                        <Text style={styles.noteTexte}>
                            {bricoleur.note != null && bricoleur.nbAvis > 0
                                ? String(Number(bricoleur.note).toFixed(1)).replace('.', ',')
                                : 'Nouveau'}{' '}
                            <Text style={styles.discret}>
                                ({bricoleur.nbAvis ?? 0} avis)
                                {bricoleur.distanceKm != null
                                    ? ` · ${bricoleur.distanceKm} km`
                                    : bricoleur.quartier
                                      ? ` · ${bricoleur.quartier}`
                                      : ''}
                            </Text>
                        </Text>
                    </View>
                </View>
                {refusee && <Badge statut="refusee" />}
                {acceptee && <Badge statut="acceptee" />}
                {onVoirProfil && <Feather name="chevron-right" size={18} color={colors.texteDiscret} />}
            </TouchableOpacity>

            {/* Message sur 2 lignes, en entier au toucher */}
            <TouchableOpacity onPress={() => setOuvert(!ouvert)} activeOpacity={0.8}>
                <Text style={styles.message} numberOfLines={ouvert ? undefined : 2}>
                    {candidature.message}
                </Text>
            </TouchableOpacity>
            {candidature.disponibilite && (
                <Text style={styles.discret}>Disponible : {candidature.disponibilite}</Text>
            )}
            {/* Tarif proposé par le bricoleur : il devient le prix de la mission si tu l'acceptes */}
            {candidature.tarif != null && (
                <Text style={styles.tarif}>Tarif proposé : {candidature.tarif} €</Text>
            )}

            {/* Réponse du client tant qu'aucun bricoleur n'est accepté */}
            {peutRepondre && candidature.statut === 'en_attente' && (
                <View style={styles.reponses}>
                    <Bouton titre="Accepter" compact onPress={onAccepter} style={{ flex: 1 }} />
                    <Bouton titre="Refuser" compact variante="secondaire" onPress={onRefuser} style={{ flex: 1 }} />
                </View>
            )}
            {/* Poser une question au candidat avant de choisir */}
            {onEcrire && !refusee && (
                <Bouton titre="Écrire au bricoleur" compact variante="secondaire" icone="message-circle" onPress={onEcrire} />
            )}
        </View>
    );
}

// Détail d'une mission que j'ai publiée : infos et candidatures reçues
export default function MissionDetailClient({ mission, nav }) {
    const { colors } = useTheme();
    const styles = useMemo(() => creerStyles(colors), [colors]);
    const insets = useSafeAreaInsets();
    // Largeur réelle des photos (mesurée : sur ordinateur l'app est plus étroite que la fenêtre)
    const [width, setWidth] = useState(0);
    const { accepterCandidature, refuserCandidature, annulerMission } = useMissions();
    const accepte = mission.bricoleurAccepte;
    const annulee = mission.etape === 'annulee';

    // Annuler la mission : possible tant qu'aucun bricoleur n'est accepté
    const annuler = () => {
        Alert.alert('Annuler cette mission ?', 'Elle disparaîtra des annonces et les bricoleurs qui ont candidaté seront prévenus.', [
            { text: 'Non', style: 'cancel' },
            {
                text: 'Oui, annuler',
                style: 'destructive',
                onPress: async () => {
                    if (await annulerMission(mission.id)) {
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                        nav.retour();
                    }
                },
            },
        ]);
    };

    // Accepter : confirmation, puis les autres candidatures sont refusées,
    // la conversation avec le bricoleur est préparée et on affiche la confirmation
    const accepter = (candidature) => {
        Alert.alert('Accepter ce bricoleur ?', `${candidature.bricoleur.nom} sera prévenu et les autres candidatures seront refusées.${
            candidature.tarif != null ? ` Le prix de la mission passera à ${candidature.tarif} €.` : ''
        }`, [
            { text: 'Annuler', style: 'cancel' },
            {
                text: 'Accepter',
                onPress: () => {
                    // false = bloqué (carte d'identité pas vérifiée) : on reste sur l'écran
                    if (accepterCandidature(mission.id, candidature.id) === false) return;
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    nav.creerConversation(candidature.bricoleur.nom, mission.titre, {
                        missionIdServeur: mission.idServeur,
                        autreIdServeur: candidature.bricoleur.idServeur,
                    });
                    nav.ouvrir('bricoleur-accepte', { missionId: mission.id });
                },
            },
        ]);
    };

    // Refuser : petit choc, la candidature est grisée
    const refuser = (candidature) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        refuserCandidature(mission.id, candidature.id);
    };

    return (
        <View style={styles.container}>
            <TouchableOpacity style={[styles.retour, { top: insets.top + 8 }]} onPress={nav.retour}>
                <Feather name="arrow-left" size={20} color={colors.texte} />
            </TouchableOpacity>

            <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
                {/* Photos de la mission (défilement horizontal) */}
                {mission.photos.length > 0 ? (
                    <ScrollView
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
                    >
                        {mission.photos.map((uri) => (
                            <Image key={uri} source={{ uri }} style={[styles.photo, { width }]} />
                        ))}
                    </ScrollView>
                ) : (
                    <View style={[styles.photo, styles.photoVide]}>
                        <Feather name="image" size={40} color={colors.placeholderIcone} />
                    </View>
                )}

                <View style={styles.contenu}>
                    {/* Titre, statut, lieu, date et prix */}
                    <Text style={styles.titre}>{mission.titre}</Text>
                    <Badge statut={mission.statut} style={styles.badge} />
                    <View style={styles.infoLigne}>
                        <Feather name="map-pin" size={13} color={colors.texteDiscret} />
                        <Text style={styles.discret}>{mission.quartier}</Text>
                        <Text style={styles.discret}>· Publiée {ilYA(mission.datePublication)}</Text>
                    </View>
                    <Text style={styles.prix}>{mission.prix} €</Text>

                    {/* Description et infos pratiques (ce que voient les bricoleurs) */}
                    {mission.description ? <Text style={styles.description}>{mission.description}</Text> : null}
                    <Text style={styles.discret}>
                        {mission.duree} · {mission.materiel === 'fourni' ? 'Matériel fourni' : 'Outils à apporter'}
                    </Text>

                    {/* Mission acceptée : accès au suivi */}
                    {(!['publiee', 'annulee'].includes(mission.etape) || mission.litige) && (
                        <Bouton
                            titre="Suivre la mission"
                            icone="clipboard"
                            onPress={() => nav.ouvrir('suivi', { missionId: mission.id })}
                            style={styles.suivre}
                        />
                    )}

                    {annulee && !mission.litige && <Text style={[styles.discret, styles.suivre]}>Tu as annulé cette mission.</Text>}

                    {/* Candidatures reçues */}
                    <Text style={styles.sectionTitre}>Candidatures ({mission.candidatures.length})</Text>
                    {mission.candidatures.length === 0 && !annulee && (
                        <Text style={styles.discret}>
                            {"Aucune candidature pour l'instant. Tu seras notifié dès qu'un bricoleur postule."}
                        </Text>
                    )}
                    {mission.candidatures.map((c) => (
                        <CarteCandidature
                            key={c.id}
                            candidature={c}
                            peutRepondre={!accepte && !annulee}
                            onAccepter={() => accepter(c)}
                            onRefuser={() => refuser(c)}
                            onEcrire={
                                !accepte && !annulee && c.bricoleur.idServeur
                                    ? () =>
                                          nav.ouvrirChat(c.bricoleur.nom, mission.titre, {
                                              missionIdServeur: mission.idServeur,
                                              autreIdServeur: c.bricoleur.idServeur,
                                          })
                                    : null
                            }
                            onVoirProfil={
                                c.bricoleur.idServeur
                                    ? () => nav.ouvrir('profil-public', { utilisateurId: c.bricoleur.idServeur, nom: c.bricoleur.nom })
                                    : null
                            }
                            styles={styles}
                            colors={colors}
                        />
                    ))}

                    {/* Contact avec le bricoleur accepté */}
                    {accepte && (
                        <View style={styles.contact}>
                            <Bouton
                                titre="Contacter via WhatsApp"
                                variante="positif"
                                onPress={() =>
                                    ouvrirWhatsApp(
                                        `Bonjour ${accepte.nom}, c'est pour la mission « ${mission.titre} » sur Brico Loc.`,
                                        accepte.telephone
                                    )
                                }
                            />
                            <Bouton
                                titre="Ouvrir le chat"
                                variante="plein"
                                icone="message-circle"
                                onPress={() =>
                                    nav.ouvrirChat(accepte.nom, mission.titre, {
                                        missionIdServeur: mission.idServeur,
                                        autreIdServeur: accepte.idServeur,
                                    })
                                }
                            />
                        </View>
                    )}

                    {/* Mission encore ouverte : le client peut l'annuler */}
                    {mission.etape === 'publiee' && (
                        <Bouton titre="Annuler la mission" variante="secondaire" icone="x-circle" onPress={annuler} style={styles.suivre} />
                    )}
                </View>
            </ScrollView>
        </View>
    );
}

const creerStyles = (colors) =>
    StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.fond },
    retour: {
        position: 'absolute',
        left: 16,
        zIndex: 10,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.ombre,
        shadowOpacity: 0.12,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    photo: { height: 220, backgroundColor: colors.placeholder },
    photoVide: { alignItems: 'center', justifyContent: 'center' },
    contenu: { padding: 16 },
    titre: { ...TYPO.h1, color: colors.texte },
    badge: { marginTop: 8 },
    infoLigne: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
    discret: { ...TYPO.petit, color: colors.texteDiscret },
    prix: { fontFamily: FONTS.bold, fontSize: 22, color: colors.texte, marginTop: 8 },
    suivre: { marginTop: 16 },
    description: { ...TYPO.texte, lineHeight: 21, color: colors.texteSecondaire, marginTop: 12, marginBottom: 4 },
    tarif: { ...TYPO.petit, fontFamily: FONTS.semi, color: JOUR.terracotta },
    sectionTitre: { ...TYPO.h2, color: colors.texte, marginTop: 24, marginBottom: 12 },
    // Carte d'une candidature
    candidature: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.bordure,
        borderRadius: 14,
        padding: 12,
        marginBottom: 12,
        gap: 8,
    },
    candidatureRefusee: { opacity: 0.5 },
    candidatureHaut: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    candidatNom: { ...TYPO.h3, color: colors.texte },
    noteLigne: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    noteTexte: { ...TYPO.petit, fontFamily: FONTS.semi, color: colors.texte },
    message: { ...TYPO.texte, lineHeight: 20, color: colors.texteSecondaire },
    reponses: { flexDirection: 'row', gap: 8, marginTop: 4 },
    contact: { gap: 12, marginTop: 12 },
});
