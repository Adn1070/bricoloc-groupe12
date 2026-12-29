# Résultats des tests — pour le groupe (PAS pour le prof)

> Ce fichier n'est **pas** déposé sur Moodle et n'est pas dans le PDF.
> Il sert au groupe à savoir ce qui a été testé, ce qui marche et ce qui reste à vérifier.

## 1. Test en ligne avec les deux comptes de test (27/12/2026)

Joué sur le vrai serveur (mobile12.mob23.ephec.be), dans la version web, avec le compte client et le compte bricoleur du document technique (page 30 du PDF).

| Étape | Résultat |
|---|---|
| Carte d'identité (image d'exemple, recto et verso) pour les deux comptes | ✅ « Identité vérifiée » |
| Publier « [TEST] Monter une étagère murale », 50 €, Ixelles, avec photo | ✅ |
| Le bricoleur trouve la mission (recherche, distance affichée) | ✅ |
| Candidature avec message, créneau le 29/12 à 10h et tarif 40 € | ✅ |
| Le client accepte : le prix devient 40 € | ✅ |
| Chat dans les deux sens | ✅ (messages reçus en 5 à 8 s) |
| Rendez-vous fixé | ✅ |
| Paiement réservé : 40 € dont 6 € de commission, 34 € pour le bricoleur | ✅ |
| Début du travail, puis fin signalée | ✅ (versement automatique prévu 3 jours après) |
| Litige signalé par le client avec photo, réponse du bricoleur | ✅ (les photos s'affichent des deux côtés) |
| Le client règle le litige lui-même (« Problème réglé, payer ») | ✅ |
| Avis : client 4★ (« Très bien ! »), bricoleur 5★ | ✅ |
| Profil du bricoleur : 4,0 · 1 avis, 34,00 € gagnés, zone gardée | ✅ |
| Décision de l'équipe sur un litige (`litiges_equipe.php`) | ⏳ Pas testé en ligne (il faut la clé). Testé sur la copie locale. |

La mission « [TEST] … » reste visible dans l'historique des deux comptes : c'est voulu, le prof voit un exemple complet.

## 2. APK Android dans l'émulateur (Android 13)

| Version | Résultat |
|---|---|
| APK 1.1.0, 1re compilation (build ae85dbbd) | ❌ **Plante dès l'ouverture** |
| APK 1.1.0 recompilé (voir plus bas) | voir la section 3 |

**Pourquoi ça plantait (Reproduire → Comprendre → Valider)**

1. **Reproduire** : installer l'APK dans l'émulateur et l'ouvrir → l'app se ferme tout de suite.
2. **Comprendre** : le journal Android dit `Unable to get provider androidx.startup.InitializationProvider … WorkDatabase`. Le modèle d'Expo SDK 58 active **R8** (un outil qui « rétrécit » le code Java pour la version finale). R8 cassait une bibliothèque Android (WorkManager).
3. **Corriger** : R8 désactivé avec `expo-build-properties` (`enableMinifyInReleaseBuilds: false` dans `app.json`). L'APK est un peu plus gros, mais il fonctionne.

**Deuxième problème : compilation EAS refusée**

Les recompilations échouaient avec `429 Too Many Requests` chez Maven Central (un serveur de bibliothèques Java qui limitait les requêtes des serveurs d'Expo). Les modules Expo sont déjà dans `node_modules`, donc le petit plugin `plugins/depots-maven-locaux.js` empêche Gradle de les chercher en ligne.

## 3. Nouvel APK dans l'émulateur (build a9718f5b, 27/12)

L'APK s'ouvre sans planter. Parcours complet joué **dans l'APK** avec deux comptes créés dans l'app, sur une copie du serveur installée sur le Mac (pour ne pas remplir la vraie base).

| Étape (dans l'APK Android) | Résultat |
|---|---|
| Ouverture, écran de connexion, conditions générales, mot de passe oublié | ✅ |
| Inscription client et bricoleur (case des conditions obligatoire) | ✅ |
| Autorisations Android : notifications, position | ✅ |
| Carte d'identité : recto et verso depuis la galerie | ✅ « Identité vérifiée » |
| Publier avec photo (recadrage Android), prix, adresse par recherche | ✅ |
| Le bricoleur voit la mission avec sa photo, position GPS reconnue | ✅ |
| Candidature : message, jour, heure, tarif 45 € | ✅ |
| Le client accepte, le prix devient 45 € | ✅ |
| Chat dans les deux sens + photo dans le chat | ✅ (voir bug 2) |
| Rendez-vous, paiement réservé (45 € − 6,75 € = 38,25 €) | ✅ |
| Démarrer, signaler la fin | ✅ |
| Litige avec photo, version du bricoleur, décision de l'équipe (payer) | ✅ « Tu as été payé » |
| Avis : bricoleur 5★ (« Excellent ! »), client 4★ (« Très bien ! ») | ✅ note 4,00 sur le profil |

**Bugs trouvés et corrigés (commit bf012b5)**

1. **Calendrier décalé sur Android** : la colonne du dimanche passait à la ligne, donc les jours étaient sous la mauvaise lettre (la date enregistrée restait juste). Cause : 7 cases de 100/7 % dépassent 100 % avec l'arrondi au pixel d'Android. Correction : 14,28 % (`components/calendrier.js`).
2. **« Message non envoyé » pour une photo dans le chat** : vu seulement avec PHP 8.5 (la copie locale). `imagedestroy()` y affiche un avertissement avant le JSON. Correction : appel retiré de `messages.php`, `photos.php` et `profil.php` (il ne sert à rien depuis PHP 8). Le vrai serveur de l'école n'est pas touché aujourd'hui, mais ces 3 fichiers peuvent être renvoyés par FTP pour être tranquilles.
3. **Déconnexion** : le formulaire gardait le nom et l'e-mail du compte précédent, en mode inscription. Correction : tout est vidé et on revient à « Se connecter » (`app/index.js`).

**Normal, pas un bug**

- Carte noire sur Android : pas de clé Google Maps. L'adresse se choisit quand même avec la recherche, mais le quartier s'affiche « Bruxelles ».
- Se connecter avec « Client » coché sur un compte bricoleur : l'app propose de passer en « Client et bricoleur ».
- La touche retour d'Android sur un onglet principal ferme l'app.

## 3 bis. APK final (build c1b67276, avec les 3 corrections)

| Vérification | Résultat |
|---|---|
| Installation et ouverture (version 1.1.0, versionCode 2) | ✅ pas de plantage |
| Déconnexion : formulaire vide, écran « Je me connecte » | ✅ |
| Calendrier : 7 colonnes, le dimanche 27 sous « D » | ✅ |

Cet APK 1.1.0 est maintenant remplacé par le 1.2.0 (section 3 ter).

## 3 ter. Version 1.2.0 : suppression du compte, support, questions fréquentes (28/12)

Seulement les nouveautés, sur la copie locale du serveur.

| Vérification | Résultat |
|---|---|
| Serveur : 59 nouveaux tests, puis les 110 anciens | ✅ tous réussis |
| App web : FAQ, demande au support, réponse de l'équipe, suppression | ✅ |
| APK : mise à jour par-dessus la 1.1.0, sans plantage | ✅ |
| APK : FAQ sans compte (lien « Aide » de la connexion) | ✅ |
| APK : demande au support, réponse de l'équipe, « 1 réponse » dans le profil, disparue après lecture | ✅ |
| APK : suppression refusée avec une mission acceptée | ✅ message clair |
| APK : suppression réussie, reconnexion impossible | ✅ |

**Bug trouvé et corrigé** : la touche retour d'Android quittait l'app depuis n'importe quel écran. Elle revient maintenant à l'écran précédent, puis à l'accueil (`hooks/use-retour-android.js`).

**APK du 28/12 (build 1ca58371, 1.2.0 / versionCode 3)** : installé par-dessus l'ancien, pas de plantage. Touche retour vérifiée : inscription et mot de passe oublié → connexion ; support → aide → profil → accueil → sortie de l'app. Le fichier pointe vers le vrai serveur et ne contient aucun mot de passe. Remplacé le 29/12 (section 3 quater).

**En ligne (28/12)** : FAQ et écran du support ouverts avec le compte bricoleur de test, page de l'équipe refusée sans clé. Envoi d'une demande et suppression pas rejoués en ligne, pour garder les comptes du prof propres.

## 3 quater. APK final du 29/12 (build 406f1681, 1.2.0 / versionCode 4)

**Bug trouvé et corrigé** : au lancement, un deuxième logo apparaissait moins d'une seconde en bas de la page de connexion. L'écran de chargement utilisait une fonction supprimée dans React Native 0.88. C'est le seul changement par rapport à l'APK du 28/12.

| Vérification (émulateur Android 13) | Résultat |
|---|---|
| Installation par-dessus l'ancien APK (même signature) | ✅ |
| Lancement filmé 2 fois : logo, barre orange, fondu vers la connexion | ✅ |
| Questions fréquentes, inscription, touche retour | ✅ pas de plantage |
| Adresse du vrai serveur, aucun mot de passe dans le fichier | ✅ |

Le parcours connecté n'a pas été rejoué sur ce fichier : il l'avait été sur les précédents et ce code n'a pas changé. Remplacé par la version 1.2.1 (section 3 quinquies).

## 3 quinquies. Version 1.2.1 : corrections de la relecture (29/12)

| Vérification (copie locale du serveur) | Résultat |
|---|---|
| Bug reproduit avant correction : tarif de 99 999 € → erreur du serveur | ✅ reproduit |
| Après correction : 99 999 € et 5 000,01 € refusés avec un message clair | ✅ |
| 5 000 € et 45,50 € acceptés ; 0 € et -3 € refusés | ✅ |
| Les 110 tests du serveur rejoués | ✅ 110 / 110 |
| App web : bouton bloqué au-dessus de 5 000 €, connexion sans boutons Apple / Google / Facebook | ✅ |
| App web : case d'âge 16 ou 18 ans selon le rôle, décochée si l'âge demandé change | ✅ |
| App web : questions sur la sécurité, support avec réponse, suppression du compte, conditions v1.4 | ✅ |

**En ligne** : `candidatures.php` envoyé (14 391 octets, comme sur le Mac), l'API répond, une candidature sans connexion est refusée (401). Le site publié contient les nouveaux textes et plus les boutons. Le tarif trop élevé n'a pas été rejoué en ligne : il faut être connecté avec un compte bricoleur.

**APK final du 29/12 (build 6bce8f8c, 1.2.1 / versionCode 5)**, dans l'émulateur Android 13 relié à la copie locale du serveur :

| Vérification | Résultat |
|---|---|
| Installation par-dessus l'ancien APK (même signature), ouverture | ✅ pas de plantage |
| Écran de connexion sans les boutons externes | ✅ |
| Inscription d'un bricoleur : 18 ans demandés, refusée tant que la case n'est pas cochée | ✅ |
| Candidature à 99 999 € : message rouge, bouton grisé, rien n'est envoyé | ✅ |
| Candidature à 40 € | ✅ enregistrée |
| Aide : thème « La sécurité » ; touche retour vers le profil | ✅ |
| Adresse du vrai serveur, aucun mot de passe dans le fichier | ✅ |

Petits défauts d'affichage vus sur Android, sans gêner l'envoi : le clavier couvre le champ « Mon tarif » pendant qu'on tape (faire défiler ferme le clavier) et le jour choisi dans le calendrier est un carré au lieu d'un rond. **Les deux sont corrigés dans la version 1.2.2.**

## 3 sexies. Version 1.2.2 : date de naissance à l'inscription (29/12)

Serveur, sur la copie locale : 192 contrôles réussis, 0 échec (23 nouveaux sur l'âge, plus les 169 précédents).

| Essai | Résultat |
|---|---|
| Date impossible (31 février), dans le futur ou en 1850 | ✅ refusée |
| Client de 16 ans pile / 16 ans demain | ✅ accepté / refusé |
| Bricoleur ou « les deux » de 18 ans pile / 18 ans demain | ✅ accepté / refusé |
| Client de 17 ans qui veut devenir bricoleur | ✅ refusé |
| Ancien compte sans date de naissance | ✅ marche comme avant |
| Date visible par les autres utilisateurs | ✅ jamais |
| Compte supprimé | ✅ date effacée |

APK 1.2.2 / versionCode 6 (build 95b59b5f), dans l'émulateur Android 13 :

| Essai | Résultat |
|---|---|
| Bricoleur né en 2010 | ✅ refusé, message sous le champ |
| Date corrigée, puis création du compte | ✅ date enregistrée dans la base |
| Adresse du vrai serveur, aucun mot de passe dans le fichier | ✅ |

Même code, dans une version d'essai de l'APK :

| Essai | Résultat |
|---|---|
| Champs visibles au-dessus du clavier (mot de passe, « Mon tarif », chat) | ✅ |
| Jour choisi dans le calendrier : rond | ✅ |
| Mon compte affiche la date, sans pouvoir la changer | ✅ |

**C'est l'APK à déposer sur Moodle.** Limite : la date est donnée par la personne. L'équipe peut la comparer avec la carte d'identité.

## 4. Ce qui n'a pas été testé

- Un **vrai téléphone Android** (seulement l'émulateur).
- La **carte sur Android** : elle reste grise sans clé Google Maps.
- Les **e-mails** du mot de passe oublié n'arrivent pas (serveur de l'école bloqué par Gmail) : accepté.
- Les **notifications push** sur Android (il faudrait Firebase).
