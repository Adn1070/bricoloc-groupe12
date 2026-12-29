# Remise du 3 janvier 2027, 20h00 — Groupe 12

Ce dossier contient ce qui sera déposé sur Moodle. **Aucun retard n'est accepté**, et la remise se fait seulement par le devoir Moodle.

## À déposer

| Fichier | État |
|---|---|
| Document technique PDF : [Bricoloc_Document_Technique_Final_Groupe12.pdf](Bricoloc_Document_Technique_Final_Groupe12.pdf) | ✅ Complet, comptes de test compris (page 30). Mis à jour le 29/12 : 32 pages. À relire par chacun. |
| Application Android `.apk` | ✅ Version 1.2.2 testée dans un émulateur Android 13 : [télécharger l'APK](https://github.com/Adn1070/bricoloc-groupe12/releases/download/v1.2.2/Brico-Loc-v1.2.2.apk). Les APK précédents (1.0.0 à 1.2.1) sont dépassés. |

Le zip du code est barré dans la consigne : il n'est plus demandé.

L'APK n'est pas dans ce dossier : il pèse environ 125 Mo et Git refuse les fichiers de plus de 100 Mo. Il est dans l'onglet **Releases** du dépôt (lien dans le tableau ci-dessus). Il faut Android 7 ou plus récent.

## La consigne, point par point

| Demandé par le prof | Où dans le PDF | État |
|---|---|---|
| Librairies et technologies utilisées | Pages 12 et 13 | ✅ |
| Fonctions natives : vibrations et notifications, avec captures réelles | Page 14 | ✅ |
| Maquettes (wireframes et mockups) | Page 17 | ✅ |
| Schéma de la base de données | Pages 7 à 9 | ✅ |
| Workflow : flux utilisateur | Pages 5, 6 et 11 | ✅ |
| Workflow : captures d'écran | Pages 18 à 23 | ✅ |
| Titre, logo, descriptions, mots-clés, âge | Page 28 | ✅ |
| Données collectées | Page 29 | ✅ |
| Comptes de test, côté client et côté bricoleur | Pages 30 et 31 | ✅ |
| Accès à la partie administration | Page 30 | 🟡 Clé à donner dans le commentaire Moodle, jamais ici |

## Ce qu'il reste à faire, dans l'ordre

- [x] Mettre les litiges en ligne : base de données, fichiers PHP, puis site
- [x] Tester le parcours complet sur une copie de test : 110 tests du serveur réussis, puis mission normale et litige joués dans l'app des deux côtés
- [x] Créer les deux comptes de test et envoyer une image d'exemple comme carte d'identité (**jamais une vraie carte**)
- [x] Jouer le parcours complet avec ces deux comptes (page 31), litige compris
- [x] Tester l'APK dans un émulateur Android : parcours complet, 3 petits bugs corrigés (détails dans [resultats-tests.md](resultats-tests.md), **fichier pour le groupe, pas pour le prof**)
- [x] Compiler le nouvel APK et contrôler le fichier (version, signature, adresse du serveur)
- [x] ~~Installer l'APK sur un vrai téléphone Android et refaire le parcours~~ : abandonné (pas de téléphone Android dans le groupe), l'APK a été testé dans l'émulateur Android 13
- [x] Retirer l'étiquette rouge de la page des comptes de test
- [x] Renvoyer par FTP `messages.php`, `photos.php` et `profil.php` de `serveur-api/` (correction PHP 8.5) : fait le 27/12, vérifié en ligne
- [x] Ajouter la suppression du compte, le support et les questions fréquentes (version 1.2.0) : app, serveur, PDF et Google Doc
- [x] Mettre ces nouveautés en ligne : `support_compte.sql`, 5 fichiers PHP et site, fait et vérifié le 28/12
- [x] Corriger les 5 points relevés à la relecture du 29/12 (version 1.2.1) : tarif d'une candidature limité à 5 000 €, boutons Apple / Google / Facebook retirés, captures de l'aide, du support et de la suppression du compte (page 23), âge minimum (16 ans client, 18 ans bricoleur), accidents et travaux interdits
- [x] Demander la date de naissance à l'inscription (version 1.2.2) : le serveur calcule l'âge (16 ans client, 18 ans bricoleur). App, site, APK, vidéos, PDF et Google Doc à jour
- [ ] Mettre la date de naissance en ligne côté serveur : `date_naissance.sql` dans phpMyAdmin **d'abord**, puis `commun.php`, `inscription.php`, `profil.php`, `compte.php` et `identites.php` par FTP
- [ ] Déposer l'APK et le PDF sur Moodle, avec la clé d'administration en commentaire

## À vérifier par le groupe

Chacun relit le PDF en entier, et surtout sa partie (les chapitres commencent à la même page dans le PDF et dans le Google Doc) :

- [ ] **Adnane** : introduction, base de données et serveur (pages 3, 4, 7 à 9, 15 et 16)
- [ ] **Soufiane** : technologies et librairies (pages 12 à 14, dont la nouvelle page vibrations et notifications)
- [ ] **Ayman** : arborescence, maquettes et fiche store (pages 10, 11, 17 et 28)
- [ ] **Coumba** : fonctionnalités et captures (pages 5, 6 et 18 à 23, dont la nouvelle page 23)
- [ ] **Soukaina** : problèmes rencontrés, méthode et IA, bilan, données collectées et comptes de test (pages 24 à 31, sauf 28)

Une erreur ? Envoyez le numéro de page et la correction dans le groupe.
