import { createContext, useContext, useMemo, useState } from 'react';

// Libellés des rôles, affichés dans le profil
export const ROLE_LABELS = {
    client: 'Client',
    bricoleur: 'Bricoleur',
    les_deux: 'Client et bricoleur',
};

const UtilisateurContext = createContext({
    utilisateur: null,
    roleActif: 'client',
    changerRole: () => {},
    deconnecter: () => {},
});

// Fournit l'utilisateur connecté (même modèle que le thème).
// utilisateur = { id, nom, email, role } avec role = 'client' | 'bricoleur' | 'les_deux'
// onDeconnexion : appelé par deconnecter() pour revenir à l'écran de connexion
export function UtilisateurProvider({ utilisateur, onDeconnexion, children }) {
    // Mode utilisé dans l'app : 'client' par défaut pour "les deux"
    const [roleActif, setRoleActif] = useState(utilisateur.role === 'bricoleur' ? 'bricoleur' : 'client');

    const valeur = useMemo(
        () => ({
            utilisateur,
            roleActif,
            // Changer de mode n'est possible que pour un compte "les deux"
            changerRole: (nouveau) => {
                if (utilisateur.role === 'les_deux') setRoleActif(nouveau);
            },
            deconnecter: () => onDeconnexion?.(),
        }),
        [utilisateur, roleActif, onDeconnexion]
    );

    return <UtilisateurContext.Provider value={valeur}>{children}</UtilisateurContext.Provider>;
}

export function useUtilisateur() {
    return useContext(UtilisateurContext);
}
