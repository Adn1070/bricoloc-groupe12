import { AGE_BRICOLEUR, AGE_CLIENT, COMMISSION, JOURS_LIBERATION } from './config';

// Textes légaux de l'app, affichés par components/conditions.js.
// Si un texte change : changer aussi sa version.
const POURCENT = Math.round(COMMISSION * 100);

export const DOCUMENTS = {
    // --- Conditions générales d'utilisation ---
    cgu: {
        titre: 'Conditions générales',
        version: '1.5 — décembre 2026',
        sections: [
            {
                titre: '1. Le service',
                texte: "Brico Loc met en relation des clients qui ont un petit travail à faire et des bricoleurs de leur quartier, à Bruxelles. Brico Loc n'est pas l'employeur des bricoleurs : chaque mission est un accord entre le client et le bricoleur.",
            },
            {
                titre: '2. Ton compte',
                texte: `Tu dois avoir au moins ${AGE_CLIENT} ans pour publier des missions comme client, et au moins ${AGE_BRICOLEUR} ans pour travailler comme bricoleur. Ta date de naissance est demandée à l'inscription et l'équipe peut la comparer avec ta carte d'identité. Donne des informations exactes. Ton mot de passe est personnel, ne le partage pas. Pour publier, candidater ou écrire dans le chat, tu dois envoyer une photo de ta carte d'identité. Tu peux supprimer ton compte à tout moment dans Profil → Mon compte, sauf si une mission est en cours.`,
            },
            {
                titre: '3. Prix et commission',
                texte: `Le client propose un prix ; le bricoleur peut proposer le sien en candidatant. Quand le client accepte une candidature, le tarif proposé devient le prix de la mission. Brico Loc garde une commission fixe de ${POURCENT} % ; le bricoleur reçoit les ${100 - POURCENT} % restants. Les montants sont affichés avant de réserver.`,
            },
            {
                titre: '4. Paiement réservé',
                texte: `Une fois le rendez-vous fixé, le client réserve le paiement : l'argent est bloqué, pas encore versé, et le bricoleur peut commencer. Quand le travail est fini, le client le vérifie et confirme : le bricoleur est alors payé. Sans réponse du client, le paiement est versé automatiquement ${JOURS_LIBERATION} jours après la fin du travail.\n\nDans cette version, le paiement est simulé : il est enregistré, mais aucun argent réel n'est débité (Stripe prévu).`,
            },
            {
                titre: '5. Annulation',
                texte: "Le client peut annuler tant que le travail n'a pas commencé. Si le paiement était réservé, il lui est rendu en entier. Une fois le travail commencé, la mission ne peut plus être annulée dans l'app.",
            },
            {
                titre: '6. En cas de désaccord',
                texte: "Parlez-en d'abord dans le chat : les messages gardent une trace de votre accord.\n\nSi ça ne suffit pas, le client peut signaler un problème dès que le travail a commencé et tant que l'argent n'est pas versé. L'argent reste alors bloqué et n'est plus versé automatiquement. Le bricoleur donne sa version, puis l'équipe Brico Loc lit les deux versions et vos messages, et décide : payer le bricoleur ou rembourser le client. Si vous trouvez un accord avant, le client peut payer le bricoleur lui-même.",
            },
            {
                titre: '7. Bon comportement',
                texte: 'Sois respectueux dans le chat et dans les avis. Les avis doivent être honnêtes et porter sur une mission réellement faite. Les contenus insultants, frauduleux ou illégaux peuvent entraîner la suppression du compte.',
            },
            {
                titre: '8. Travaux interdits',
                texte: "Brico Loc sert aux petits travaux. Certains sont trop dangereux et sont interdits, même si les deux personnes sont d'accord :\n• le gaz et les chaudières\n• l'installation électrique : tableau, câblage, nouvelles prises (changer une lampe reste permis, courant coupé)\n• la toiture et les travaux en hauteur\n• les murs porteurs et l'amiante\n\nPour ces travaux, fais appel à un professionnel qualifié. L'équipe peut supprimer une mission interdite.",
            },
            {
                titre: '9. Sécurité et accidents',
                texte: "Le client signale les dangers qu'il connaît chez lui. Le bricoleur utilise du matériel en bon état et arrête le travail s'il n'est pas sûr. En cas d'accident grave, appelez d'abord le 112.\n\nBrico Loc ne fournit pas d'assurance. Avant de commencer, chacun vérifie avec son assureur ce qui est couvert : une assurance familiale ne couvre pas toujours un travail payé.",
            },
        ],
    },

    // --- Politique de confidentialité (RGPD) ---
    confidentialite: {
        titre: 'Confidentialité',
        version: '1.5 — décembre 2026',
        sections: [
            {
                titre: '1. Ce que nous enregistrons',
                texte: "• Ton compte : nom, date de naissance, e-mail, rôle, quartier, photo de profil et téléphone (facultatif)\n• Ton mot de passe, sous forme illisible (haché) : personne ne peut le lire, même l'équipe\n• Les photos de ta carte d'identité\n• Ta zone et la position des missions que tu publies\n• Tes missions, candidatures, messages, paiements et avis\n• Les problèmes signalés sur une mission : explications, photo et décision\n• Tes demandes au support et nos réponses\n• Les erreurs de l'app (écran, type d'appareil) et l'identifiant de ton téléphone pour les notifications",
            },
            {
                titre: '2. À quoi ça sert',
                texte: "Uniquement à faire fonctionner l'app : te connecter, afficher les missions proches, organiser le travail, t'envoyer des notifications et corriger les bugs. Ta date de naissance sert à vérifier l'âge minimum. Tes données ne sont jamais vendues et il n'y a pas de publicité.\n\nNous les utilisons parce qu'elles sont nécessaires au service que tu demandes en créant ton compte. Pour la position de ton téléphone, les notifications et l'appareil photo, l'app te demande d'abord ton accord. Elle reçoit seulement les photos que tu choisis.",
            },
            {
                titre: '3. Ce que les autres voient',
                texte: "Tout le monde voit ton nom, ta photo, ton quartier, ta note et tes avis. La position d'une mission est arrondie à environ 500 m. Ton numéro et la position exacte ne sont partagés qu'entre le client et le bricoleur accepté. Ta date de naissance n'est jamais montrée aux autres.\n\nSi un problème est signalé, les explications et la photo sont visibles par ces deux personnes et par l'équipe Brico Loc, qui peut aussi lire vos messages sur cette mission pour décider.",
            },
            {
                titre: "4. Ta carte d'identité",
                texte: "Elle sert à renforcer la confiance entre voisins. Les photos sont rangées dans un dossier fermé au public. Seule l'équipe Brico Loc peut les voir, pour les contrôler ; elles ne sont jamais montrées aux autres utilisateurs.",
            },
            {
                titre: '5. Où sont tes données',
                texte: "Elles sont hébergées sur le serveur de l'EPHEC, en Belgique. Certains services extérieurs reçoivent aussi des données techniques, parfois hors de l'Union européenne :\n• Expo, Apple et Google pour les notifications\n• Apple, Google ou OpenStreetMap pour afficher les cartes\n• Expo pour la version web\n• WhatsApp, seulement si tu choisis de l'ouvrir",
            },
            {
                titre: '6. Combien de temps',
                texte: "Tes données sont gardées tant que ton compte existe. Quand tu le supprimes, elles sont effacées tout de suite : nom, date de naissance, e-mail, téléphone, zone, photos, carte d'identité, messages et demandes au support. Restent seulement, au nom de « Compte supprimé », tes missions terminées ou annulées (titre, quartier et prix), les paiements, les litiges réglés et les avis : l'autre personne en a besoin.\n\nSi l'équipe refuse ta carte d'identité, les photos sont effacées tout de suite.",
            },
            {
                titre: '7. Tes droits (RGPD)',
                texte: "Tu peux modifier ton e-mail, ton téléphone, ta photo, ta zone et ton rôle dans ton profil. Tu peux supprimer ton compte toi-même dans Profil → Mon compte. Pour une copie de tes données ou une autre question, écris-nous dans Profil → Aide et support. Tu peux couper les notifications et la localisation à tout moment. En cas de problème, tu peux contacter l'Autorité de protection des données (autoriteprotectiondonnees.be).",
            },
        ],
    },

    // --- Mentions légales ---
    mentions: {
        titre: 'Mentions légales',
        version: '1.0 — décembre 2026',
        sections: [
            {
                titre: 'Éditeur',
                texte: "Brico Loc est un projet étudiant réalisé par le groupe 12 du cours Mobile Technology de l'EPHEC, à Bruxelles. Ce n'est pas une société commerciale.",
            },
            {
                titre: 'Hébergement',
                texte: "Données et serveur : EPHEC, Belgique.\nVersion web de l'app : Expo (EAS Hosting).",
            },
            {
                titre: 'Cartes',
                texte: "Sur le web, les cartes viennent d'OpenStreetMap, © les contributeurs d'OpenStreetMap.",
            },
            {
                titre: 'Responsabilité',
                texte: "Le service est fourni tel quel, dans le cadre d'un cours, sans garantie de disponibilité.",
            },
        ],
    },
};
