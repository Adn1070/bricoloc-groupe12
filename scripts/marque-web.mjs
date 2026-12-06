// Ajoute l'identité Brico Loc aux pages de la version web (après « npx expo export --platform web »).
// Titre, logo pour l'onglet et l'écran d'accueil, couleurs du design system.
// Usage : node scripts/marque-web.mjs dist
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dossier = process.argv[2] ?? 'dist';
const entete = [
    '<title>Brico Loc</title>',
    '<meta name="description" content="Des voisins pour tous vos petits travaux">',
    '<meta name="theme-color" content="#E07A3E">',
    '<link rel="manifest" href="/manifest.json">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    '<meta name="apple-mobile-web-app-capable" content="yes">',
    '<meta name="mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-title" content="Brico Loc">',
    '<style>body{background-color:#F4F1EC;}</style>',
].join('');

for (const fichier of readdirSync(dossier).filter((f) => f.endsWith('.html'))) {
    const chemin = join(dossier, fichier);
    let html = readFileSync(chemin, 'utf8');
    html = html.replace(/<title>[^<]*<\/title>/g, '').replace('<html lang="en">', '<html lang="fr">');
    // Pas de zoom automatique de l'iPhone quand on touche un champ de texte (chat, formulaires)
    html = html.replace(
        /<meta name="viewport"[^>]*>/,
        '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover"/>'
    );
    html = html.replace('</head>', `${entete}</head>`);
    writeFileSync(chemin, html);
    console.log('Marque ajoutée :', fichier);
}
