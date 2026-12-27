// Plugin de configuration Expo (Android).
// Les modules Expo (groupes expo.* et host.exp.exponent) sont fournis dans node_modules
// (dossiers local-maven-repo). Sans ce filtre, Gradle les demande d'abord à Maven Central :
// la réponse normale est 404, mais si Maven Central limite les serveurs de compilation
// (erreur 429 « Too Many Requests », vue le 27/12/2026 sur EAS), la compilation échoue.
// On dit donc à Gradle de ne jamais chercher ces groupes sur les dépôts en ligne.
const { withProjectBuildGradle } = require('expo/config-plugins');

const FILTRE = '{ content { excludeGroupByRegex "expo\\\\..*"; excludeGroup "host.exp.exponent" } }';

module.exports = function depotsMavenLocaux(config) {
    return withProjectBuildGradle(config, (c) => {
        let texte = c.modResults.contents;
        if (texte.includes('excludeGroup "host.exp.exponent"')) return c; // déjà appliqué
        // Seulement dans le bloc allprojects (dépendances de l'app)
        texte = texte.replace(/allprojects\s*\{\s*repositories\s*\{([\s\S]*?)\n  \}/, (bloc, depots) => {
            const filtres = depots
                .replace(/google\(\)/, `google() ${FILTRE}`)
                .replace(/mavenCentral\(\)/, `mavenCentral() ${FILTRE}`)
                .replace(/maven \{ url 'https:\/\/www\.jitpack\.io' \}/, `maven { url 'https://www.jitpack.io'; content { excludeGroupByRegex "expo\\\\..*"; excludeGroup "host.exp.exponent" } }`);
            return bloc.replace(depots, filtres);
        });
        c.modResults.contents = texte;
        return c;
    });
};
