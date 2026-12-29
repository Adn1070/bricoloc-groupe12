import { AGE_BRICOLEUR, AGE_CLIENT, COMMISSION, JOURS_LIBERATION } from './config';

// Questions fréquentes, affichées par components/faq.js (Profil → Aide et support, et écran de connexion).
// Les chiffres viennent de config.js : ils restent justes si on change la commission ou le délai.
const POURCENT = Math.round(COMMISSION * 100);

export const FAQ = [
    {
        theme: 'Mon compte',
        questions: [
            {
                q: "Pourquoi faut-il une carte d'identité ?",
                r: "Pour la confiance entre voisins. Elle est demandée avant de publier, candidater ou écrire dans le chat. Seule l'équipe Brico Loc peut voir les photos. Tu l'envoies dans Profil → Carte d'identité.",
            },
            {
                q: 'Je peux être client et bricoleur ?',
                r: 'Oui. Dans Profil → Mon rôle, choisis « Les deux ». Tu changes ensuite de mode en haut de ton profil.',
            },
            {
                q: "J'ai oublié mon mot de passe",
                r: "Sur l'écran de connexion, touche « Mot de passe oublié ? ». Un code à 6 chiffres est envoyé à ton adresse e-mail, valable 15 minutes. Regarde aussi dans les courriers indésirables.",
            },
            {
                q: 'Comment supprimer mon compte ?',
                r: 'Dans Profil → Mon compte, tout en bas. Tes données et tes photos sont effacées tout de suite. Il faut d’abord finir ou annuler tes missions en cours.',
            },
        ],
    },
    {
        theme: 'Les missions',
        questions: [
            {
                q: 'Comment publier une mission ?',
                r: 'En mode client, touche le bouton orange « + ». Ajoute un titre, une description, un prix et l’adresse sur la carte. Les photos sont facultatives, mais elles aident les bricoleurs.',
            },
            {
                q: 'Quel prix sera payé à la fin ?',
                r: 'Le bricoleur peut proposer son tarif en candidatant. Quand le client accepte, ce tarif devient le prix de la mission.',
            },
            {
                q: "Quand le bricoleur reçoit-il l'adresse ?",
                r: "Avant l'acceptation, il voit seulement le quartier et une zone approximative. Une fois le bricoleur accepté, donnez-vous l'adresse exacte dans le chat.",
            },
            {
                q: 'Comment annuler ?',
                r: "Le client peut annuler tant que le travail n'a pas commencé. Si le paiement était réservé, il lui est rendu en entier.",
            },
        ],
    },
    {
        theme: 'Le paiement',
        questions: [
            {
                q: 'Quand le bricoleur est-il payé ?',
                r: `L'argent est réservé avant le travail, puis versé quand le client confirme que tout est fait. Sans réponse du client, il est versé automatiquement après ${JOURS_LIBERATION} jours.`,
            },
            {
                q: 'Combien prend Brico Loc ?',
                r: `Une commission fixe de ${POURCENT} %. Le bricoleur reçoit les ${100 - POURCENT} % restants. Le détail est affiché avant de réserver.`,
            },
            {
                q: 'Est-ce que je paie avec de l’argent réel ?',
                r: "Non. Dans cette version, le paiement est simulé : il est enregistré, mais aucun argent n'est débité.",
            },
            {
                q: 'Le travail est mal fait, que faire ?',
                r: "Parles-en d'abord dans le chat. Si ça ne suffit pas, ouvre le suivi de la mission et touche « Signaler un problème » : l'argent reste bloqué, puis l'équipe décide.",
            },
        ],
    },
    {
        theme: 'La sécurité',
        questions: [
            {
                q: "Que faire en cas d'accident ?",
                r: "Si quelqu'un est blessé, appelez d'abord le 112. Arrêtez le travail, prenez des photos et prévenez chacun votre assureur. Écris-nous ensuite dans Profil → Aide et support. Brico Loc ne fournit pas d'assurance : vérifie avant la mission ce que la tienne couvre.",
            },
            {
                q: 'Quels travaux sont interdits ?',
                r: "Le gaz et les chaudières, l'installation électrique (tableau, câblage, nouvelles prises), la toiture et les travaux en hauteur, les murs porteurs et l'amiante. Pour ces travaux, il faut un professionnel qualifié.",
            },
            {
                q: 'Quel âge faut-il avoir ?',
                r: `Au moins ${AGE_CLIENT} ans pour publier une mission, et au moins ${AGE_BRICOLEUR} ans pour travailler comme bricoleur. Tu donnes ta date de naissance à l'inscription : elle sert à vérifier ton âge et les autres ne la voient pas.`,
            },
        ],
    },
];

// Sujets d'une demande au support (mêmes clés que support.php)
export const SUJETS_SUPPORT = [
    { key: 'compte', label: 'Mon compte' },
    { key: 'mission', label: 'Une mission' },
    { key: 'paiement', label: 'Un paiement' },
    { key: 'bug', label: "Un bug dans l'app" },
    { key: 'autre', label: 'Autre' },
];
export const libelleSujet = (cle) => SUJETS_SUPPORT.find((s) => s.key === cle)?.label ?? 'Autre';
