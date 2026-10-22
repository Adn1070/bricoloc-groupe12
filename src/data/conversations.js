// Conversations de démonstration (en mémoire, en attendant la base de données)
export const CONVERSATIONS_INITIALES = [
    {
        id: '1',
        nom: 'Sofia B.',
        mission: 'Monter une armoire IKEA',
        nonLus: 1,
        messages: [
            { id: '1-1', texte: "Bonjour ! Tu es dispo cette semaine pour l'armoire ?", de: 'autre', heure: '10:15' },
            { id: '1-2', texte: 'Oui, demain à 18h ça te va ?', de: 'moi', heure: '10:30' },
            { id: '1-3', texte: 'Parfait, à demain 18h !', de: 'autre', heure: '10:42' },
        ],
    },
    {
        id: '2',
        nom: 'Karim L.',
        mission: 'Fixer une étagère murale',
        nonLus: 0,
        messages: [
            { id: '2-1', texte: 'Salut, je peux passer samedi matin.', de: 'moi', heure: '17:50' },
            { id: '2-2', texte: 'Tu as une perceuse ?', de: 'autre', heure: '18:05' },
        ],
    },
    {
        id: '3',
        nom: 'Julie D.',
        mission: 'Monter un lit double',
        nonLus: 0,
        messages: [
            { id: '3-1', texte: 'Le lit est monté, tout est solide.', de: 'moi', heure: '16:20' },
            { id: '3-2', texte: 'Super, il est parfait !', de: 'autre', heure: '16:34' },
            { id: '3-3', texte: 'Avec plaisir, bonne soirée.', de: 'moi', heure: '16:40' },
            { id: '3-4', texte: 'Merci pour ton aide !', de: 'autre', heure: '16:45' },
        ],
    },
];
