import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { definirUtilisateurJournal } from './services/journal';
import { carteIdentiteApi, photoProfilApi, profilApi, supprimerCompteApi, versUtilisateurApp } from './services/api';
import { sauverFavoris, sauverSession } from './services/session';

// Libellés des rôles, affichés dans le profil
export const ROLE_LABELS = {
    client: 'Client',
    bricoleur: 'Bricoleur',
    les_deux: 'Client et bricoleur',
};

// Zone par défaut d'un nouvel utilisateur
export const ZONE_PAR_DEFAUT = { quartier: 'Ixelles', latitude: 50.8333, longitude: 4.3667 };

const UtilisateurContext = createContext({
    utilisateur: null,
    jeton: null,
    roleActif: 'client',
    changerRole: () => {},
    modifierProfil: () => {},
    deconnecter: () => {},
    identiteVerifiee: true,
    exigerIdentite: () => true,
    definirOuvertureIdentite: () => {},
});

// Garde seulement les champs connus (sinon un champ absent effacerait la valeur actuelle)
const sansVides = (objet) => Object.fromEntries(Object.entries(objet).filter(([, v]) => v !== undefined));

// Mode utilisé dans l'app selon le rôle du compte ('client' par défaut pour "les deux")
function modeDuRole(role, modeActuel = 'client') {
    if (role === 'bricoleur') return 'bricoleur';
    if (role === 'client') return 'client';
    return modeActuel;
}

// Fournit l'utilisateur connecté (même modèle que le thème).
// utilisateur = { id, idServeur, nom, email, role, photo, quartier, latitude, longitude }
// role = 'client' | 'bricoleur' | 'les_deux', photo = URL ou null.
// Toutes les modifications sont enregistrées en base (profil.php), puis gardées dans la session.
// onDeconnexion : appelé par deconnecter() pour revenir à l'écran de connexion
// jeton : badge de connexion renvoyé par l'API, utilisé pour les appels qui demandent d'être connecté
export function UtilisateurProvider({ utilisateur: depart, jeton = null, onDeconnexion, children }) {
    // Copie modifiable de l'utilisateur (photo, zone, rôle, email, mot de passe)
    const [utilisateur, setUtilisateur] = useState(() => ({ photo: null, ...ZONE_PAR_DEFAUT, ...depart }));
    // Mode de départ : celui du compte, ou la tuile choisie à la connexion pour un compte "les deux"
    const [roleActif, setRoleActif] = useState(() => modeDuRole(depart.role, depart.modeInitial));

    // Écran « Carte d'identité » à ouvrir quand une action la demande (fourni par la navigation)
    const ouvertureIdentite = useRef(null);

    // À l'ouverture : profil relu sur le serveur (ex. carte d'identité validée ou refusée entre-temps)
    useEffect(() => {
        if (!jeton) return;
        profilApi('moi', {}, jeton)
            .then((serveur) => {
                const suivant = sansVides(versUtilisateurApp(serveur));
                setUtilisateur((actuel) => {
                    const complet = { ...actuel, ...suivant };
                    // Gardé dans la session : à jour même sans réseau au prochain lancement
                    sauverSession(jeton, complet);
                    return complet;
                });
                // Rôle changé depuis un autre appareil : le mode actif s'adapte
                setRoleActif((mode) => modeDuRole(suivant.role, mode));
            })
            .catch(() => {}); // pas de réseau : on garde le profil de la session
    }, [jeton]);

    // Les bugs enregistrés indiquent quel utilisateur les a rencontrés
    useEffect(() => {
        definirUtilisateurJournal(utilisateur.idServeur);
        return () => definirUtilisateurJournal(null);
    }, [utilisateur.idServeur]);

    const valeur = useMemo(() => {
        // Profil renvoyé par le serveur : mis à jour dans l'app et dans la session (reste après fermeture)
        const appliquerProfil = (serveur) => {
            // sansVides : un compte sans quartier garde la zone par défaut (sinon « undefined » et plus de distances)
            const suivant = { ...utilisateur, ...sansVides(versUtilisateurApp(serveur)) };
            setUtilisateur(suivant);
            // Si le rôle change, le mode actif s'adapte
            setRoleActif((mode) => modeDuRole(suivant.role, mode));
            sauverSession(jeton, suivant);
            return true;
        };

        // Débloqué SEULEMENT si le serveur confirme « vérifiée » (pas de réponse = pas vérifié)
        const identiteVerifiee = utilisateur.identite === 'verifiee';

        return {
            utilisateur,
            jeton,
            roleActif,
            identiteVerifiee,
            // Actions mission (publier, candidater, accepter, suivi, chat) : carte d'identité obligatoire.
            // Renvoie true si on peut continuer ; sinon explique pourquoi et propose de la vérifier.
            // suite = { nom, params } : écran à ouvrir une fois la carte validée (ex. publier)
            exigerIdentite: (suite = null) => {
                if (identiteVerifiee) return true;
                const refusee = utilisateur.identite === 'refusee';
                Alert.alert(
                    refusee ? 'Carte d’identité refusée' : 'Vérifie ton identité',
                    refusee
                        ? 'Ta carte d’identité n’a pas été acceptée. Envoie une nouvelle photo, nette et en entier.'
                        : 'Pour la sécurité de tous, une photo de ta carte d’identité est demandée avant de publier, candidater ou échanger sur une mission. Elle n’est jamais visible par les autres utilisateurs.',
                    [
                        { text: 'Plus tard', style: 'cancel' },
                        { text: 'Vérifier maintenant', onPress: () => ouvertureIdentite.current?.(suite) },
                    ]
                );
                return false;
            },
            definirOuvertureIdentite: (ouvrir) => {
                ouvertureIdentite.current = ouvrir;
            },
            // Envoie une face de la carte (recto / verso). Renvoie null si c'est bon, sinon le message d'erreur
            envoyerCarteIdentite: async (face, uri) => {
                try {
                    appliquerProfil(await carteIdentiteApi(face, uri, jeton));
                    return null;
                } catch (e) {
                    return e.message;
                }
            },
            // Changer de mode n'est possible que pour un compte "les deux"
            changerRole: (nouveau) => {
                if (utilisateur.role === 'les_deux') setRoleActif(nouveau);
            },
            // Modifie le profil sur le serveur : photo, zone (quartier + coordonnées) ou rôle.
            // Renvoie true si c'est enregistré ; sinon un message d'erreur s'affiche.
            modifierProfil: async (champs) => {
                try {
                    let serveur;
                    if ('photo' in champs) {
                        serveur = champs.photo
                            ? await photoProfilApi(champs.photo, jeton)
                            : await profilApi('supprimer_photo', {}, jeton);
                    } else {
                        serveur = await profilApi('modifier', champs, jeton);
                    }
                    return appliquerProfil(serveur);
                } catch (e) {
                    Alert.alert('Profil non enregistré', e.message);
                    return false;
                }
            },
            // Changer d'e-mail ou de mot de passe : le serveur vérifie le mot de passe actuel.
            // Renvoie null si c'est bon, sinon le message d'erreur à afficher.
            changerEmail: async (email, motDePasse) => {
                try {
                    appliquerProfil(await profilApi('email', { email, mot_de_passe: motDePasse }, jeton));
                    return null;
                } catch (e) {
                    return e.message;
                }
            },
            changerMotDePasse: async (ancien, nouveau) => {
                try {
                    await profilApi('mot_de_passe', { ancien, nouveau }, jeton);
                    return null;
                } catch (e) {
                    return e.message;
                }
            },
            // Supprime le compte sur le serveur (mot de passe vérifié), puis retour à la connexion.
            // Renvoie null si c'est fait, sinon le message d'erreur à afficher.
            supprimerCompte: async (motDePasse) => {
                try {
                    await supprimerCompteApi(motDePasse, jeton);
                } catch (e) {
                    return e.message;
                }
                await sauverFavoris(utilisateur.idServeur, []); // favoris gardés dans le téléphone
                onDeconnexion?.({ compteSupprime: true });
                return null;
            },
            deconnecter: () => onDeconnexion?.(),
        };
    }, [utilisateur, jeton, roleActif, onDeconnexion]);

    return <UtilisateurContext.Provider value={valeur}>{children}</UtilisateurContext.Provider>;
}

export function useUtilisateur() {
    return useContext(UtilisateurContext);
}
