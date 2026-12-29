import { Platform } from 'react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { journaliser } from './journal';
import { codeDisponibilite, depuisDateSql, formaterDispo, versDateSql } from '../utils/dates';

// =============================================================
// api.js — Communication entre l'app et l'API PHP du serveur
// Toutes les demandes au serveur passent par ici.
// =============================================================

// Adresse de l'API sur l'hébergement EPHEC
export const API_URL = 'https://mobile12.mob23.ephec.be/api';

// Temps maximum d'attente d'une réponse (sinon la roue tournerait sans fin)
const DELAI_MAX = 15000;

// Fonction appelée quand le serveur répond 401 (jeton expiré ou invalide) : retour à la connexion.
// Elle est fournie par l'écran de connexion (app/index.js).
let surSessionExpiree = null;
export function definirSessionExpiree(fonction) {
    surSessionExpiree = fonction;
}
// Pendant la suppression du compte, une synchro peut recevoir un 401 : ce n'est pas une session expirée
let suppressionEnCours = false;

// Envoie une demande à l'API et renvoie la réponse JSON.
// fichier : 'connexion.php', 'missions.php'…
// methode : 'GET' ou 'POST' ; corps : données à envoyer ; jeton : badge de connexion
// En cas de problème, lance une erreur avec un message lisible pour l'utilisateur.
export async function appelApi(fichier, { methode = 'GET', corps, jeton } = {}) {
    const entetes = { 'Content-Type': 'application/json' };
    if (jeton) entetes.Authorization = `Bearer ${jeton}`;

    // Coupe la demande si le serveur ne répond pas à temps
    const controleur = new AbortController();
    const minuteur = setTimeout(() => controleur.abort(), DELAI_MAX);
    let reponse;
    try {
        reponse = await fetch(`${API_URL}/${fichier}`, {
            method: methode,
            headers: entetes,
            signal: controleur.signal,
            // Le jeton est aussi glissé dans les données : l'hébergement de l'école
            // supprime parfois l'en-tête Authorization
            body: methode === 'GET' ? undefined : JSON.stringify({ ...corps, ...(jeton ? { jeton } : {}) }),
        });
    } catch (e) {
        journaliser('api', `Serveur injoignable (${fichier})`, e?.message);
        throw new Error('Impossible de joindre le serveur. Vérifie ta connexion internet.');
    } finally {
        clearTimeout(minuteur);
    }

    let donnees;
    try {
        donnees = await reponse.json();
    } catch {
        journaliser('api', `Réponse illisible (${fichier})`, `Statut HTTP ${reponse.status}`);
        throw new Error('Réponse du serveur illisible. Réessaie dans un instant.');
    }

    if (!reponse.ok || donnees.ok === false) {
        const erreur = new Error(donnees.erreur || 'Une erreur est survenue.');
        erreur.statut = reponse.status; // 401 = plus connecté
        // Jeton refusé alors qu'on était connecté : la session a expiré, on revient à la connexion
        if (reponse.status === 401 && jeton && !suppressionEnCours) surSessionExpiree?.();
        // Erreurs serveur (500…) : enregistrées. Les refus normaux (mauvais mot de passe…) ne sont pas des bugs.
        if (reponse.status >= 500) journaliser('api', `${fichier} : ${erreur.message}`, `Statut HTTP ${reponse.status}`);
        throw erreur;
    }
    return donnees;
}

// Transforme l'utilisateur renvoyé par l'API au format utilisé dans l'app.
// id reste 'moi' pour les écrans encore simulés ; idServeur = le vrai id en base.
export function versUtilisateurApp(u) {
    return {
        id: 'moi',
        idServeur: Number(u.id),
        nom: u.nom,
        email: u.email,
        telephone: u.telephone || '',
        naissance: u.date_naissance || null,
        role: u.role,
        photo: u.photo_profil || null,
        quartier: u.quartier || undefined,
        latitude: u.latitude != null ? Number(u.latitude) : undefined,
        longitude: u.longitude != null ? Number(u.longitude) : undefined,
        note: u.note_moyenne != null ? Number(u.note_moyenne) : null,
        // Carte d'identité : 'aucune' | 'verifiee' | 'refusee' (undefined = serveur pas encore à jour)
        identite: u.identite_statut ?? undefined,
        identiteRecto: u.identite_recto_ok != null ? Number(u.identite_recto_ok) === 1 : undefined,
        identiteVerso: u.identite_verso_ok != null ? Number(u.identite_verso_ok) === 1 : undefined,
    };
}

// Connexion : renvoie { jeton, utilisateur }
export function connexionApi(email, motDePasse) {
    return appelApi('connexion.php', {
        methode: 'POST',
        corps: { email, mot_de_passe: motDePasse },
    });
}

// Inscription : renvoie { jeton, utilisateur }
export function inscriptionApi({ nom, naissance, email, motDePasse, role, cgu }) {
    return appelApi('inscription.php', {
        methode: 'POST',
        corps: { nom, date_naissance: naissance, email, mot_de_passe: motDePasse, role, cgu: cgu === true },
    });
}

// --- Missions ---

// Durées : valeurs de la base <-> libellés affichés dans l'app
const DUREES_API = { moins_1h: '< 1h', environ_2h: 'Environ 2h', demi_journee: 'Demi-journée' };
const DUREES_APP = { '< 1h': 'moins_1h', 'Environ 2h': 'environ_2h', 'Demi-journée': 'demi_journee' };

// Étape de l'app selon le statut enregistré en base
const ETAPES = {
    publiee: 'publiee',
    en_candidature: 'publiee',
    acceptee: 'acceptee',
    en_cours: 'en_cours',
    realisee: 'attente_paiement',
    terminee: 'terminee',
    annulee: 'annulee',
};

// Transforme une mission de l'API au format des écrans de l'app.
// monIdServeur : id en base de l'utilisateur connecté (ses missions deviennent les « miennes »)
export function versMissionApp(m, monIdServeur) {
    const estMoi = Number(m.client_id) === Number(monIdServeur);
    const clientId = estMoi ? 'moi' : `u${m.client_id}`;
    // Photos envoyées sur le serveur (adresses complètes) ; les anciennes photos de test sont ignorées
    const photos = (m.photos || '').split('|').filter((url) => /^https?:\/\//.test(url));
    const photo = photos[0] ?? null;
    return {
        id: `api-${m.id}`,
        idServeur: Number(m.id),
        depuisApi: true,
        titre: m.titre,
        description: m.description || '',
        prix: Number(m.prix_propose),
        quartier: m.quartier || '',
        latitude: m.latitude != null ? Number(m.latitude) : null,
        longitude: m.longitude != null ? Number(m.longitude) : null,
        duree: DUREES_API[m.duree_estimee] || 'Environ 2h',
        materiel: m.materiel || 'fourni',
        auteurId: clientId,
        // Téléphone : donné par le serveur seulement entre le client et le bricoleur accepté
        client: {
            id: clientId,
            idServeur: Number(m.client_id),
            nom: m.client_nom,
            telephone: m.client_telephone || null,
            // Note donnée par les bricoleurs (null = pas encore d'avis)
            note: m.client_note != null ? Number(m.client_note) : null,
            nbAvis: m.client_nb_avis != null ? Number(m.client_nb_avis) : null,
        },
        photos,
        photo,
        // Acceptée + rendez-vous enregistré = étape « rendez-vous fixé »
        etape: m.statut === 'acceptee' && m.date_rendez_vous ? 'rdv_fixe' : ETAPES[m.statut] || 'publiee',
        dateRendezVous: depuisDateSql(m.date_rendez_vous),
        rendezVous: m.date_rendez_vous ? `Rendez-vous ${formaterDispo(depuisDateSql(m.date_rendez_vous))}` : null,
        // Fin du travail signalée par le bricoleur (paiement libéré 3 jours après sans réponse du client)
        dateFinTravail: depuisDateSql(m.date_fin_travail),
        // Paiement enregistré en base (montants calculés par le serveur)
        // statut : 'reserve' (argent bloqué), 'litige' (bloqué, problème signalé), 'paye' (versé au bricoleur) ou 'rembourse' (mission annulée)
        paiement:
            m.paiement_total != null
                ? {
                      prix: Number(m.paiement_total),
                      commission: Number(m.paiement_commission),
                      net: Number(m.paiement_net),
                      moyen: m.paiement_moyen,
                      statut: m.paiement_statut || 'paye',
                      date: (m.date_paiement || '').replace(' ', 'T'),
                  }
                : null,
        // Problème signalé par le client (reçu seulement par le client et le bricoleur accepté)
        litige: m.litige_statut
            ? {
                  statut: m.litige_statut,
                  motif: m.litige_motif,
                  description: m.litige_description || '',
                  photo: m.litige_photo || null,
                  reponse: m.litige_reponse || null,
                  decision: m.litige_decision || null,
              }
            : null,
        // Avis du client sur le bricoleur, et du bricoleur sur le client
        avisClient:
            m.avis_client_note != null
                ? {
                      note: Number(m.avis_client_note),
                      commentaire: m.avis_client_commentaire || '',
                      date: (m.avis_client_date || '').replace(' ', 'T'),
                  }
                : null,
        avisBricoleur:
            m.avis_bricoleur_note != null
                ? {
                      note: Number(m.avis_bricoleur_note),
                      commentaire: m.avis_bricoleur_commentaire || '',
                      date: (m.avis_bricoleur_date || '').replace(' ', 'T'),
                  }
                : null,
        // Date MySQL « 2026-11-20 17:16:01 » -> format ISO lisible par JavaScript
        datePublication: (m.date_creation || '').replace(' ', 'T'),
        nbCandidaturesServeur: Number(m.nb_candidatures || 0),
        // Bricoleur accepté (renvoyé par candidatures.php, action « synchro »)
        bricoleurAccepte: m.bricoleur_id
            ? {
                  id: Number(m.bricoleur_id) === Number(monIdServeur) ? 'moi' : `u${m.bricoleur_id}`,
                  idServeur: Number(m.bricoleur_id),
                  nom: m.bricoleur_nom,
                  telephone: m.bricoleur_telephone || null,
              }
            : null,
        // Candidatures connues (seulement pour mes missions ou mes candidatures)
        ...(m.candidatures ? { candidatures: m.candidatures.map((c) => versCandidatureApp(c, monIdServeur)) } : {}),
    };
}

// --- Candidatures ---

// Anciennes disponibilités (avant le calendrier) : valeurs de la base -> libellés
const DISPOS_API = { aujourdhui: "Aujourd'hui", demain: 'Demain', cette_semaine: 'Cette semaine' };

// Transforme une candidature de l'API au format des écrans
function versCandidatureApp(c, monIdServeur) {
    const estMoi = Number(c.bricoleur_id) === Number(monIdServeur);
    return {
        id: `cand-api-${c.id}`,
        idServeur: Number(c.id),
        bricoleur: {
            id: estMoi ? 'moi' : `u${c.bricoleur_id}`,
            idServeur: Number(c.bricoleur_id),
            nom: c.bricoleur_nom || 'Moi',
            note: c.bricoleur_note != null ? Number(c.bricoleur_note) : null,
            nbAvis: Number(c.bricoleur_nb_avis || 0),
            quartier: c.bricoleur_quartier || null,
            distanceKm: null,
        },
        message: c.message || '',
        // Date précise si elle existe (calendrier), sinon l'ancienne disponibilité approximative
        disponibilite: c.date_disponible
            ? formaterDispo(depuisDateSql(c.date_disponible))
            : DISPOS_API[c.disponibilite] || c.disponibilite,
        dateDisponible: depuisDateSql(c.date_disponible),
        tarif: c.tarif_propose != null ? Number(c.tarif_propose) : null,
        statut: c.statut,
        date: (c.date_candidature || '').replace(' ', 'T'),
    };
}

// Envoie la candidature du bricoleur : renvoie l'id créé en base
export async function candidaterApi(missionIdServeur, { message, dateDisponible, tarif }, jeton) {
    const reponse = await appelApi('candidatures.php', {
        methode: 'POST',
        jeton,
        corps: {
            action: 'candidater',
            mission_id: missionIdServeur,
            message,
            disponibilite: codeDisponibilite(dateDisponible),
            date_disponible: versDateSql(dateDisponible),
            tarif_propose: tarif,
        },
    });
    return reponse.id;
}

// Le client accepte une candidature (les autres sont refusées par le serveur)
export function accepterCandidatureApi(candidatureIdServeur, jeton) {
    return appelApi('candidatures.php', {
        methode: 'POST',
        jeton,
        corps: { action: 'accepter', candidature_id: candidatureIdServeur },
    });
}

// Le client refuse une candidature
export function refuserCandidatureApi(candidatureIdServeur, jeton) {
    return appelApi('candidatures.php', {
        methode: 'POST',
        jeton,
        corps: { action: 'refuser', candidature_id: candidatureIdServeur },
    });
}

// Mes missions publiées (avec candidatures) + les missions où j'ai candidaté
export async function synchroCandidaturesApi(jeton) {
    const reponse = await appelApi('candidatures.php', {
        methode: 'POST',
        jeton,
        corps: { action: 'synchro' },
    });
    return [...reponse.mes_missions, ...reponse.mes_candidatures];
}

// Liste des missions ouvertes
export async function chargerMissionsApi() {
    const reponse = await appelApi('missions.php');
    return reponse.missions;
}

// Publie une mission (connexion requise) : renvoie l'id créé en base
export async function publierMissionApi(mission, jeton) {
    const reponse = await appelApi('missions.php', {
        methode: 'POST',
        jeton,
        corps: {
            titre: mission.titre,
            description: mission.description,
            prix_propose: mission.prix,
            duree_estimee: DUREES_APP[mission.duree] || null,
            materiel: mission.materiel,
            quartier: mission.quartier,
            latitude: mission.latitude,
            longitude: mission.longitude,
        },
    });
    return reponse.id;
}

// Envoie une photo de mission au serveur (formulaire avec fichier).
// uri : adresse de la photo dans le téléphone. Renvoie l'adresse publique de la photo.
// Réduit la photo dans le téléphone AVANT l'envoi (1200 px de large, JPEG compressé) :
// une photo d'iPhone fait 3 à 5 Mo, réduite elle pèse ~200 Ko → envoi rapide même en 4G/5G
// et sous la taille maximale acceptée par le serveur.
async function reduirePhoto(uri) {
    try {
        const image = await ImageManipulator.manipulate(uri).resize({ width: 1200 }).renderAsync();
        const resultat = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
        return resultat.uri;
    } catch (e) {
        journaliser('erreur', 'Réduction de photo impossible', e?.message);
        return uri; // en secours : la photo d'origine
    }
}

// Envoie une photo au serveur dans un formulaire (fichier + champs texte) et renvoie la réponse JSON.
// fichierPhp : 'photos.php' ou 'messages.php' ; champs : { mission_id, action… }
async function envoyerFichierApi(fichierPhp, champs, uri, jeton) {
    const uriReduite = await reduirePhoto(uri);
    // Sur le web, le navigateur veut un vrai fichier (Blob), pas le format téléphone { uri, name, type }
    const fichierWeb = Platform.OS === 'web' ? await (await fetch(uriReduite)).blob() : null;

    // Le formulaire est recréé à chaque essai (un FormData ne se renvoie pas deux fois)
    const formulaire = () => {
        const f = new FormData();
        Object.entries(champs).forEach(([cle, valeur]) => f.append(cle, String(valeur)));
        f.append('jeton', jeton);
        if (fichierWeb) f.append('photo', fichierWeb, 'photo.jpg');
        else f.append('photo', { uri: uriReduite, name: 'photo.jpg', type: 'image/jpeg' });
        return f;
    };
    // Envoi avec XMLHttpRequest et non fetch : depuis le SDK 58, le fetch d'Expo (expo/fetch)
    // refuse les fichiers au format React Native { uri, name, type } (« Unsupported FormDataPart »).
    // Renvoie un objet qui imite la réponse de fetch (ok, status, json()).
    const envoyer = () =>
        new Promise((resoudre, rejeter) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', `${API_URL}/${fichierPhp}`);
            xhr.setRequestHeader('Authorization', `Bearer ${jeton}`);
            xhr.timeout = 30000; // 30 secondes maximum
            xhr.onload = () =>
                resoudre({
                    ok: xhr.status >= 200 && xhr.status < 300,
                    status: xhr.status,
                    json: async () => JSON.parse(xhr.responseText),
                });
            xhr.onerror = () => rejeter(new Error('Erreur réseau (XMLHttpRequest)'));
            xhr.ontimeout = () => rejeter(new Error("Délai dépassé pendant l'envoi"));
            xhr.send(formulaire());
        });

    let reponse;
    try {
        reponse = await envoyer();
    } catch {
        // Réseau mobile instable : on réessaie une fois après 2 secondes
        try {
            await new Promise((r) => setTimeout(r, 2000));
            reponse = await envoyer();
        } catch (e) {
            journaliser('api', `Envoi de photo impossible (réseau, ${fichierPhp})`, e?.message);
            throw new Error("Impossible d'envoyer la photo. Vérifie ta connexion internet.");
        }
    }
    const donnees = await reponse.json().catch(() => ({}));
    if (!reponse.ok || donnees.ok === false) {
        const message = donnees.erreur || `Erreur ${reponse.status} pendant l'envoi de la photo`;
        journaliser('api', `${fichierPhp} : ${message}`, `Statut HTTP ${reponse.status}`);
        throw new Error(message);
    }
    return donnees;
}

// Photo d'une mission : renvoie l'adresse publique de la photo
export async function envoyerPhotoApi(missionIdServeur, uri, jeton) {
    const donnees = await envoyerFichierApi('photos.php', { mission_id: missionIdServeur }, uri, jeton);
    return donnees.url;
}

// Le client annule sa mission (tant qu'aucun bricoleur n'est accepté)
export function annulerMissionApi(missionIdServeur, jeton) {
    return appelApi('missions.php', { methode: 'POST', jeton, corps: { action: 'annuler', mission_id: missionIdServeur } });
}

// --- Mot de passe oublié (mot_de_passe_oublie.php), sans être connecté ---
// 'demander' { email } → code envoyé ; 'verifier' { email, code } ; 'changer' { email, code, mot_de_passe } → { jeton, utilisateur }
export async function motDePasseOublieApi(action, corps) {
    return appelApi('mot_de_passe_oublie.php', { methode: 'POST', corps: { action, ...corps } });
}

// --- Profil (profil.php) ---

// action = modifier | supprimer_photo | email | mot_de_passe | moi ; renvoie le profil à jour (format serveur)
export async function profilApi(action, corps, jeton) {
    const reponse = await appelApi('profil.php', { methode: 'POST', jeton, corps: { action, ...corps } });
    return reponse.utilisateur;
}

// --- Suppression du compte (compte.php) ---

export async function supprimerCompteApi(motDePasse, jeton) {
    suppressionEnCours = true;
    try {
        await appelApi('compte.php', { methode: 'POST', jeton, corps: { action: 'supprimer', mot_de_passe: motDePasse } });
    } finally {
        // Laisse finir les synchros déjà parties avec l'ancien jeton
        setTimeout(() => {
            suppressionEnCours = false;
        }, 3000);
    }
}

// --- Support (support.php) ---

// Demande au format de l'app ; nouvelle = réponse de l'équipe pas encore lue
const versDemandeApp = (d) => ({
    id: Number(d.id),
    sujet: d.sujet,
    message: d.message,
    reponse: d.reponse || null,
    nouvelle: Boolean(d.reponse) && Number(d.reponse_vue) === 0,
    date: depuisDateSql(d.date_creation),
    dateReponse: depuisDateSql(d.date_reponse),
});
const supportApi = (action, corps, jeton) => appelApi('support.php', { methode: 'POST', jeton, corps: { action, ...corps } });

// Mes demandes et les réponses de l'équipe
export async function listeSupportApi(jeton) {
    return (await supportApi('liste', {}, jeton)).demandes.map(versDemandeApp);
}
// Nouvelle demande : renvoie la liste à jour
export async function envoyerSupportApi(sujet, message, jeton) {
    return (await supportApi('envoyer', { sujet, message }, jeton)).demandes.map(versDemandeApp);
}
export function marquerSupportVuApi(jeton) {
    return supportApi('vu', {}, jeton);
}

// --- Profil public et favoris (utilisateurs.php) ---

// Profil public d'un utilisateur : infos, avis reçus et « est-il dans mes favoris ? »
export async function profilPublicApi(utilisateurIdServeur, jeton) {
    const r = await appelApi('utilisateurs.php', {
        methode: 'POST',
        jeton,
        corps: { action: 'voir', utilisateur_id: utilisateurIdServeur },
    });
    const p = r.profil;
    return {
        idServeur: Number(p.id),
        nom: p.nom,
        photo: p.photo_profil || null,
        quartier: p.quartier || null,
        role: p.role,
        note: p.note_moyenne != null ? Number(p.note_moyenne) : null,
        nbAvis: Number(p.nb_avis || 0),
        missionsRealisees: Number(p.missions_realisees || 0),
        missionsPubliees: Number(p.missions_publiees || 0),
        membreDepuis: depuisDateSql(p.date_creation),
        favori: Boolean(r.favori),
        avis: r.avis.map((a, index) => ({
            id: `avis-${index}`,
            note: Number(a.note),
            commentaire: a.commentaire || '',
            auteur: a.auteur_nom,
            mission: a.mission_titre,
            date: (a.date_creation || '').replace(' ', 'T'),
        })),
    };
}

// Ajoute ou retire un bricoleur de mes favoris ; renvoie true s'il est maintenant en favori
export async function basculerFavoriApi(utilisateurIdServeur, jeton) {
    const r = await appelApi('utilisateurs.php', {
        methode: 'POST',
        jeton,
        corps: { action: 'favori', utilisateur_id: utilisateurIdServeur },
    });
    return Boolean(r.favori);
}

// Mes bricoleurs favoris
export async function favorisApi(jeton) {
    const r = await appelApi('utilisateurs.php', { methode: 'POST', jeton, corps: { action: 'favoris' } });
    return r.favoris.map((u) => ({
        idServeur: Number(u.id),
        nom: u.nom,
        photo: u.photo_profil || null,
        quartier: u.quartier || null,
        note: u.note_moyenne != null ? Number(u.note_moyenne) : null,
        nbAvis: Number(u.nb_avis || 0),
    }));
}

// Nouvelle photo de profil ; renvoie le profil à jour (format serveur)
export async function photoProfilApi(uri, jeton) {
    const donnees = await envoyerFichierApi('profil.php', { action: 'photo' }, uri, jeton);
    return donnees.utilisateur;
}

// Une face de la carte d'identité (face = 'recto' | 'verso') : renvoie le profil à jour
export async function carteIdentiteApi(face, uri, jeton) {
    const donnees = await envoyerFichierApi('profil.php', { action: 'identite', face }, uri, jeton);
    return donnees.utilisateur;
}

// --- Suivi d'une mission (suivi.php) ---

// Étape après l'acceptation : action = rdv | commencer | terminer | payer | avis
export function suiviApi(action, missionIdServeur, extra, jeton) {
    return appelApi('suivi.php', {
        methode: 'POST',
        jeton,
        corps: { action, mission_id: missionIdServeur, ...extra },
    });
}

// --- Problème sur une mission (litige.php) ---

// action = signaler { motif, description } (client) | repondre { texte } (bricoleur)
export function litigeApi(action, missionIdServeur, extra, jeton) {
    return appelApi('litige.php', {
        methode: 'POST',
        jeton,
        corps: { action, mission_id: missionIdServeur, ...extra },
    });
}

// Photo du problème (facultative, envoyée après le signalement)
export function envoyerPhotoLitigeApi(missionIdServeur, uri, jeton) {
    return envoyerFichierApi('litige.php', { action: 'photo', mission_id: missionIdServeur }, uri, jeton);
}

// --- Chat (messages.php) ---

// Transforme un message de l'API au format de l'écran Chat
function versMessageApp(m, monIdServeur) {
    const date = depuisDateSql(m.date_envoi) ?? new Date();
    const deux = (n) => String(n).padStart(2, '0');
    return {
        id: `msg-${m.id}`,
        idServeur: Number(m.id),
        texte: m.contenu || '',
        image: m.image_url || null,
        de: Number(m.expediteur_id) === Number(monIdServeur) ? 'moi' : 'autre',
        heure: `${deux(date.getHours())}:${deux(date.getMinutes())}`,
        lu: Boolean(Number(m.lu)),
    };
}

// Identifiant d'une conversation : une mission + l'autre personne
export const idConversation = (missionIdServeur, autreIdServeur) => `api-m${missionIdServeur}-u${autreIdServeur}`;

// Mes conversations (une par mission et par personne, questions avant acceptation comprises) et leurs messages
export async function synchroMessagesApi(jeton, monIdServeur) {
    const reponse = await appelApi('messages.php', { methode: 'POST', jeton, corps: { action: 'synchro' } });
    return reponse.conversations.map((c) => {
        const messages = c.messages.map((m) => versMessageApp(m, monIdServeur));
        return {
            id: idConversation(c.mission_id, c.autre_id),
            missionIdServeur: Number(c.mission_id),
            depuisApi: true,
            nom: c.autre_nom,
            autreIdServeur: Number(c.autre_id),
            mission: c.titre,
            messages,
            nonLus: messages.filter((m) => m.de === 'autre' && !m.lu).length,
        };
    });
}

// Envoie un message texte ; renvoie le message enregistré
export async function envoyerMessageApi(missionIdServeur, texte, jeton, monIdServeur, destinataireIdServeur) {
    const reponse = await appelApi('messages.php', {
        methode: 'POST',
        jeton,
        corps: { action: 'envoyer', mission_id: missionIdServeur, destinataire_id: destinataireIdServeur, texte },
    });
    return versMessageApp(reponse.message, monIdServeur);
}

// Envoie une photo dans le chat ; renvoie le message enregistré
export async function envoyerPhotoChatApi(missionIdServeur, uri, jeton, monIdServeur, destinataireIdServeur) {
    const donnees = await envoyerFichierApi(
        'messages.php',
        { action: 'photo', mission_id: missionIdServeur, destinataire_id: destinataireIdServeur },
        uri,
        jeton
    );
    return versMessageApp(donnees.message, monIdServeur);
}

// Marque comme lus les messages reçus dans une conversation
export function marquerLuApi(missionIdServeur, jeton, autreIdServeur) {
    return appelApi('messages.php', {
        methode: 'POST',
        jeton,
        corps: { action: 'lu', mission_id: missionIdServeur, autre_id: autreIdServeur },
    });
}

// --- Notifications push ---

// Enregistre le jeton push de ce téléphone pour l'utilisateur connecté (null = ne plus rien recevoir)
export function enregistrerJetonPushApi(jetonPush, jeton) {
    return appelApi('push.php', { methode: 'POST', jeton, corps: { push_token: jetonPush } });
}
