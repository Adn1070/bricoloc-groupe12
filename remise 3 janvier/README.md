# Remise du 3 janvier 2027, 20h00 — Groupe 12

Ce dossier contient ce qui sera déposé sur Moodle. **Aucun retard n'est accepté**, et la remise se fait seulement par le devoir Moodle.

## À déposer

| Fichier | État |
|---|---|
| Document technique PDF : [Bricoloc_Document_Technique_Final_Groupe12.pdf](Bricoloc_Document_Technique_Final_Groupe12.pdf) | ✅ Complet, comptes de test compris (page 27). À relire par chacun. |
| Application Android `.apk` | ✅ Version 1.1.0 testée dans un émulateur Android 13 : [télécharger l'APK](https://expo.dev/artifacts/eas/OC8hnGWdch0ONjH66uS9lY9cPyBV0HkUUom61G38X5o.apk). Les APK précédents sont dépassés (le premier 1.1.0 plantait à l'ouverture). |

Le zip du code est barré dans la consigne : il n'est plus demandé.

L'APK ne sera pas dans ce dossier : il pèse environ 125 Mo et GitHub refuse les fichiers de plus de 100 Mo. Le lien est dans le tableau ci-dessus. Il faut Android 7 ou plus récent.

## La consigne, point par point

| Demandé par le prof | Où dans le PDF | État |
|---|---|---|
| Librairies et technologies utilisées | Pages 11 et 12 | ✅ |
| Maquettes (wireframes et mockups) | Page 15 | ✅ |
| Schéma de la base de données | Pages 6 à 8 | ✅ |
| Workflow : flux utilisateur | Pages 4, 5 et 10 | ✅ |
| Workflow : captures d'écran | Pages 16 à 20 | ✅ |
| Titre, logo, descriptions, mots-clés, âge | Page 25 | ✅ |
| Données collectées | Page 26 | ✅ |
| Comptes de test, côté client et côté bricoleur | Pages 27 et 28 | ✅ |
| Accès à la partie administration | Page 27 | 🟡 Clé à donner dans le commentaire Moodle, jamais ici |

## Ce qu'il reste à faire, dans l'ordre

- [x] Mettre les litiges en ligne : base de données, fichiers PHP, puis site
- [x] Tester le parcours complet sur une copie de test : 110 tests du serveur réussis, puis mission normale et litige joués dans l'app des deux côtés
- [x] Créer les deux comptes de test et envoyer une image d'exemple comme carte d'identité (**jamais une vraie carte**)
- [x] Jouer le parcours complet avec ces deux comptes (page 28), litige compris
- [x] Tester l'APK dans un émulateur Android : parcours complet, 3 petits bugs corrigés (détails dans [resultats-tests.md](resultats-tests.md), **fichier pour le groupe, pas pour le prof**)
- [x] Compiler le nouvel APK et contrôler le fichier (version, signature, adresse du serveur)
- [x] ~~Installer l'APK sur un vrai téléphone Android et refaire le parcours~~ : abandonné (pas de téléphone Android dans le groupe), l'APK a été testé dans l'émulateur Android 13
- [x] Retirer l'étiquette rouge de la page 27 du PDF
- [x] Renvoyer par FTP `messages.php`, `photos.php` et `profil.php` de `serveur-api/` (correction PHP 8.5) : fait le 27/12, vérifié en ligne
- [ ] Déposer l'APK et le PDF sur Moodle, avec la clé d'administration en commentaire

## À vérifier par le groupe

Chacun relit le PDF en entier, et surtout sa partie :

- [ ] **Adnane** : base de données et serveur (pages 6 à 8, 13 et 14)
- [ ] **Soufiane** : technologies et librairies (pages 11 et 12)
- [ ] **Ayman** : maquettes et fiche store (pages 15 et 25)
- [ ] **Coumba** : fonctionnalités et captures (pages 4, 5 et 16 à 20)
- [ ] **Soukaina** : problèmes rencontrés, données collectées et comptes de test (pages 21, 22 et 26 à 28)

Une erreur ? Envoyez le numéro de page et la correction dans le groupe.
