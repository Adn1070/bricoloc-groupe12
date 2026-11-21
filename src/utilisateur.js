import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { definirUtilisateurJournal } from './services/journal';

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
});

// Mode utilisé dans l'app selon le rôle du compte ('client' par défaut pour "les deux")
function modeDuRole(role, modeActuel = 'client') {
    if (role === 'bricoleur') return 'bricoleur';
    if (role === 'client') return 'client';
    return modeActuel;
}

// Fournit l'utilisateur connecté (même modèle que le thème).
// utilisateur = { id, nom, email, role, photo, quartier, latitude, longitude, motDePasse }
// role = 'client' | 'bricoleur' | 'les_deux', photo = URI ou null.
// SIMULATION : le mot de passe est gardé en mémoire uniquement (l'API le vérifiera).
// onDeconnexion : appelé par deconnecter() pour revenir à l'écran de connexion
// jeton : badge de connexion renvoyé par l'API, utilisé pour les appels qui demandent d'être connecté
export function UtilisateurProvider({ utilisateur: depart, jeton = null, onDeconnexion, children }) {
    // Copie modifiable de l'utilisateur (photo, zone, rôle, email, mot de passe)
    const [utilisateur, setUtilisateur] = useState(() => ({ photo: null, ...ZONE_PAR_DEFAUT, ...depart }));
    // Mode de départ : celui du compte, ou la tuile choisie à la connexion pour un compte "les deux"
    const [roleActif, setRoleActif] = useState(() => modeDuRole(depart.role, depart.modeInitial));

    // Les bugs enregistrés indiquent quel utilisateur les a rencontrés
    useEffect(() => {
        definirUtilisateurJournal(utilisateur.idServeur);
        return () => definirUtilisateurJournal(null);
    }, [utilisateur.idServeur]);

    const valeur = useMemo(
        () => ({
            utilisateur,
            jeton,
            roleActif,
            // Changer de mode n'est possible que pour un compte "les deux"
            changerRole: (nouveau) => {
                if (utilisateur.role === 'les_deux') setRoleActif(nouveau);
            },
            // SIMULATION : met à jour le profil en mémoire (sera envoyé à l'API).
            // Si le rôle change, le mode actif s'adapte.
            modifierProfil: (champs) => {
                setUtilisateur((u) => ({ ...u, ...champs }));
                if (champs.role) setRoleActif((mode) => modeDuRole(champs.role, mode));
            },
            deconnecter: () => onDeconnexion?.(),
        }),
        [utilisateur, jeton, roleActif, onDeconnexion]
    );

    return <UtilisateurContext.Provider value={valeur}>{children}</UtilisateurContext.Provider>;
}

export function useUtilisateur() {
    return useContext(UtilisateurContext);
}
