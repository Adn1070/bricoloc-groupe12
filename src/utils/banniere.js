// Petit relais entre « une nouveauté arrive » (candidature, message…) et la bannière affichée
// en haut de l'écran (components/banniere-app.js). Utilisé par la version web des notifications.

const abonnes = new Set();

// Affiche une bannière : { titre, texte, data } (data = écran à ouvrir quand on la touche)
export function afficherBanniere(banniere) {
    abonnes.forEach((fonction) => fonction(banniere));
}

// La bannière s'abonne au démarrage ; renvoie la fonction pour se désabonner
export function ecouterBannieres(fonction) {
    abonnes.add(fonction);
    return () => abonnes.delete(fonction);
}
