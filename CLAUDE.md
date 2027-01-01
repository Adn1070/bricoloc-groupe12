# CLAUDE.md — Contexte complet du projet Bricoloc

> Ce fichier est lu automatiquement par Claude Code à chaque session.
> Il résume TOUT ce qui a été fait et décidé jusqu'au 21/11/2026 (séance 3 du bootcamp).
> Voir aussi `AGENTS.md` (règles Expo : toujours vérifier la doc de la version du SDK utilisée).
> Aucun mot de passe ni clé n'est écrit ici : ils sont dans `../bricoloc-api/config.php` (jamais sur Git).

---

## 1. Qui je suis et comment travailler avec moi

- **Adnane El Filali** (Adn), étudiant en bloc 3 E-business (spécialisation e-commerce) à l'EPHEC Bruxelles. Groupe 12.
- **Niveau développeur : débutant.** Mes cours étaient surtout PHP / SQL / HTML. Je découvre JavaScript et React Native.
- **Toujours répondre en français**, simplement, sans jargon non expliqué. Explique **ce que tu fais et pourquoi** (je dois justifier chaque choix technique au prof).
- **Je préfère que tu fasses les choses toi-même** (modifier les fichiers, lancer les commandes) plutôt que de me donner des instructions. Si une étape doit être faite par moi (FileZilla, iPhone, phpMyAdmin…), donne des étapes numérotées très précises.
- **Commentaires courts en français** dans le code.
- **Après chaque étape qui marche : un commit Git** avec un message clair en français.
- **Vérifier que l'app compile** (pas d'erreur de syntaxe) avant de dire que c'est fini.
- **Le design ne doit pas avoir l'air « fait par une IA »** : rester sur le design system du groupe (section 5), pas de styles génériques.
- Ne pas casser ce qui existe : on **étend**, on ne refait pas.
- Méthode de debug demandée par le prof (slide « Corriger un bug avec l'IA ») : **1. Reproduire** (écran, actions, résultat attendu / observé) → **2. Comprendre** (message exact, fichiers concernés, cause probable) → **3. Valider** (retester le cas, puis le parcours principal, puis commit).

---

## 2. Le cours et le calendrier

- Cours **B3043EC — Mobile Technology** (UE B304, EPHEC). Format : bootcamp « Développement Mobile », 3 samedis + 1 après-midi de setup.
- Objectif final : **vraie app mobile compilée** (pas une PWA), multi-plateforme, avec notifications push, vibration, API + BDD en ligne, prête pour le store.
- Grille d'évaluation : maîtrise du framework, qualité maquette UI/UX, **intégration BDD & API**, fonctionnalités natives, **compilation/packaging store**, qualité/finition, autonomie, implication, capacité à debugger seul, résultat final.
- **Séance 1** : modèle de données, BDD, wireframes, design system.
- **Séance 2 (07/11/2026, hackathon)** : V1 navigable + fonctions natives. Livré : zip du code + PDF « Référentiel technique » + PDF « Méthodologie et choix ».
- **Séance 3 (21/11/2026, aujourd'hui)** — déroulé du prof :
  1. Matin — **Connecter les données** : backend en ligne et premier aller-retour API ✅ (fait)
  2. Matin — **Tester et corriger** : accès, erreurs et parcours sur téléphone 🟡 (en cours)
  3. Après-midi — **Compiler la V1** : signature, version, installation de contrôle ❌
  4. Après-midi — **Préparer la suite** : fiche store et démonstration finale ❌
  - **Priorité du prof : terminer le parcours principal avant d'ajouter des fonctionnalités.**

### Membres du groupe 12 (rôles du pitch)
| Membre | Rôle |
|---|---|
| Adnane El Filali | Base de données & backend (lead technique) |
| Soufiane Ben Said | API & intégrations |
| Ayman Boussettaoui | UI/UX & design system |
| Coumba Thiam | Développement frontend & coordination |
| Soukaina El Karroumi | Tests, debug & documentation |

---

## 3. Le projet Bricoloc

**Concept :** marketplace de bricolage entre voisins à Bruxelles. Un **client** publie une mission (titre, description, jusqu'à 3 photos, prix proposé, adresse choisie sur une carte, durée, matériel). Les **bricoleurs** du quartier candidatent (message, disponibilité, tarif). Le client accepte un candidat, ils s'organisent par chat (ou WhatsApp), suivi de mission par étapes, paiement réservé avant le travail et versé après confirmation, puis avis réciproques (1 à 5 étoiles).

- **Rôles** : `client`, `bricoleur`, `les_deux` (un compte « les deux » bascule de mode depuis le profil).
- **Commission fixe de 15 %** partout (pitch, UI/UX, SQL, app). Exemple : mission 50,00 € → 7,50 € plateforme, 42,50 € bricoleur.
- **Statuts de mission** : Publiée (gris), En candidature (orange clair), Acceptée (bleu clair), En cours (bleu foncé), Terminée (vert), Annulée / Refusée (rouge). En base il existe aussi `realisee` (= en attente de paiement, affiché « En cours »).
- Paiement : simulé dans l'app ; prévu **Stripe en mode test** (« la bascule en production ne demande que le changement de clés »).

---

## 4. Stack technique et environnement

| Élément | Détail |
|---|---|
| App | **React Native + Expo SDK 58** (passé de 57 à 58 le 21/11), **JavaScript** (pas TypeScript, converti volontairement) |
| React Native | 0.88.1 |
| Navigation | `expo-router` seulement comme point d'entrée (`src/app`), navigation réelle = **pile d'écrans dans `src/components/main-app.js`** |
| Test | **Expo Go** sur iPhone (le même code tourne sur Android) |
| IDE | **WebStorm** sur MacBook Air (puce Apple) |
| Node / npm | Node 24, npm 11 |
| Back-end | **API PHP** + **MySQL/MariaDB** sur l'hébergement EPHEC |
| Git | dépôt local dans `bricoloc/`, branche `main` ; le groupe utilise aussi **GitHub** pour partager le code entre les membres (ce dossier n'a pas de remote configuré) |

### Emplacements sur le Mac
```
~/Documents/Hackathon/Bricoloc/
├── Base de données/      (fichiers SQL et ERD des soumissions)
├── Code/
│   ├── bricoloc/         ← L'APP (dépôt Git, ce fichier CLAUDE.md est ici)
│   ├── bricoloc-api/     ← L'API PHP (pas dans Git, envoyée par FTP)
│   ├── sauvegarde-sdk57/ (anciens package.json / lock / app.json avant SDK 58)
│   ├── bricoloc (config WebStorm)/  (ancien dossier .idea, ignorable)
│   ├── Bricoloc_Code_Groupe12.zip   (zip remis à la séance 2)
│   └── package-lock.json (créé par erreur, inutile, peut être supprimé)
├── Documentation/        (PDF Référentiel technique, Méthodologie, Changements)
├── Pitch/  ├── UI-UX & design/  └── Visuels/
```
⚠️ Le dossier a été déplacé le 11/11 (rangement) : l'ancien chemin `~/Documents/bricoloc` n'existe plus.

### ⚠️ Pièges connus de l'environnement
- **WebStorm a le dossier `Code` comme projet**, donc chaque nouveau terminal s'ouvre dans `Code %` → **toujours faire `cd bricoloc`** avant npm / git / expo (sinon : `package.json does not exist`, `not a git repository`). Solution durable : Settings → Tools → Terminal → Start directory = `.../Code/bricoloc`.
- **Deux onglets de terminal** : `Local` = Expo tourne ici (touche `r` = recharger, Ctrl+C = arrêter, `npx expo start -c` = vider le cache) ; `Local (2)` = toutes les autres commandes. Taper `r` dans le mauvais onglet lance un 2e Expo (port 8082) → répondre `n`.
- **Installer un paquet** : `npx expo install <paquet>` (jamais `npm install <paquet>`), dans `bricoloc/`.
- **Expo Go sur iPhone ne supporte que le dernier SDK.** Le 21/11, Expo Go s'est mis à jour en SDK 58 → erreurs `Cannot find native module 'ExpoAsset'` / `ExponentConstants`. Corrigé en passant le projet en SDK 58 (`npx expo install expo@^58.0.0 --fix` puis `npx expo install --fix`).
- Après ajout d'une bibliothèque native : relancer `npx expo start -c` puis recharger.
- **Android** : pas de téléphone Android perso → émulateur Android Studio (Virtual Device Manager, puis touche `a` dans Expo) ou téléphone d'un camarade. La carte Android compilée demandera une clé Google Maps (`app.json` → `android.config.googleMaps.apiKey`, actuellement un texte à remplacer).

---

## 5. Design system (dossier UI/UX du groupe — à respecter)

- Couleurs : **terracotta `#E07A3E`** (principal), **ardoise `#2B3A42`** (secondaire/texte), fond `#F4F1EC`, vert `#5B8C5A` (succès), rouge `#D9534F` (alerte).
- **Mode nuit** : fond `#12181C`, cartes `#1C262C`, texte `#F2EEE8`. Bascule uniquement depuis le profil.
- Polices : **Poppins** (titres) + **Inter** (texte). Typo : H1 22 Bold, H2 18 SemiBold, H3 16 SemiBold, texte 14, petit 12, boutons 15 Bold.
- Boutons (`components/bouton.js`) : `principal` (orange plein), `secondaire` (contour orange), `plein` (ardoise), `positif` (vert + WhatsApp) ; props `compact`, `chargement`, `desactive`.
- Barre du bas : Accueil, Mes missions, Chat, Profil + **bouton flottant « + » orange** pour publier (client).
- Logo : maison orange + clé à molette (« Brico » ardoise, « Loc » terracotta). **Garder le logo actuel.**
- Tout est centralisé dans `src/theme.js` (`JOUR`, `NUIT`, `FONTS`, `TYPO`, `STATUTS_COULEURS`, `useTheme()`). Les écrans font `const styles = useMemo(() => creerStyles(colors), [colors])`.
- Exemples localisés à **Bruxelles** (Ixelles, Schaerbeek, Saint-Gilles…).

---

## 6. Architecture de l'app (`bricoloc/src`)

| Chemin | Rôle |
|---|---|
| `app/_layout.js` | Polices, thème, barre d'état, `installerJournal()`, `<GardeErreur>` autour de l'app |
| `app/index.js` | **Connexion / inscription reliées à l'API** (rôle, champs, œil, case d'âge et de conditions). Relit la session au démarrage. Une fois connecté, rend `UtilisateurProvider > MissionsProvider > MainApp` |
| `screens/accueil-bricoleur.js` | (ex-`app/home.js`, sorti du dossier des routes le 16/12) Accueil bricoleur : « Bonjour {prénom} », recherche, filtres (Tous / Mon quartier / < 5 km / Prix), panneau rayon + tri, cartes mission, **tirer pour actualiser** (recharge l'API) |
| `components/main-app.js` | Navigation : onglet actif + **pile d'écrans** (`ouvrir(nom, params, {remplacer})`, `retour()`), conversations du chat, informe le journal de l'écran affiché |
| `components/` | `bouton`, `badge`, `bottom-nav`, `bouton-ajouter`, `avatar`, `logo`, `choix-lieu` (carte pour choisir l'adresse), `mini-carte-mission`, `panneau-bas`, `en-tete`, `segments`, `etoile`, `coeur`, `ecran-resultat`, `garde-erreur` (écran « Oups » si plantage) |
| `screens/` | `mission-detail` (bricoleur), `mission-detail-client`, `publier`, `mission-publiee`, `ma-candidature`, `candidature-envoyee`, `bricoleur-accepte`, `suivi-mission`, `mission-realisee`, `paiement`, `paiement-recu`, `paiements`, `mission-terminee`, `evaluation`, `evaluations`, `avis-client`, `mes-missions`, `messages`, `chat`, `profil`, `mon-compte` |
| `services/api.js` | **Tous les appels au serveur** : `appelApi()`, `connexionApi`, `inscriptionApi`, `chargerMissionsApi`, `publierMissionApi`, `envoyerPhotoApi`, conversions `versUtilisateurApp` / `versMissionApp` |
| `services/session.js` | Jeton + profil dans **expo-secure-store** (reste connecté après fermeture de l'app) ; `effacerSession()` à la déconnexion |
| `services/journal.js` | **Journal des bugs** : `journaliser(niveau, message, details)`, `installerJournal()` (attrape les plantages), infos utilisateur / écran / appareil |
| `utilisateur.js` | Contexte `useUtilisateur()` : `utilisateur`, `jeton`, `roleActif`, `changerRole`, `modifierProfil`, `deconnecter` |
| `missions.js` | Contexte `useMissions()` : missions (API + locales), `rechargerMissions`, `publierMission` (→ API + photos), et toute la **simulation** du parcours |
| `theme.js` | Design system jour / nuit |
| `data/` | `config.js` (**DELAIS** de simulation en secondes, numéro WhatsApp d'exemple), `missions.js` (exemples + `completerMission`, `statutDeMission`, `STATUT_LABELS`), `bricoleurs.js`, `quartiers.js` (coordonnées), `conversations.js`, `historique.js` |
| `utils/` | `distance.js` (Haversine), `notifications.js` (locales), `prix.js` (commission 15 %), `dates.js`, `texte.js`, `whatsapp.js`, `activite.js` |

### Points importants du code
- **`id: 'moi'`** est encore utilisé partout pour « l'utilisateur connecté » dans les écrans simulés. Le vrai id en base est `utilisateur.idServeur`. Les missions de l'API ont `id: 'api-<id>'`, `idServeur`, `depuisApi: true` ; celles du client connecté ont `auteurId: 'moi'`.
- ⚠️ **SDK 58 : le `fetch` global est `expo/fetch`**, qui refuse les fichiers `{ uri, name, type }` dans un FormData (« Unsupported FormDataPart implementation », vu comme une erreur réseau). Les envois de fichiers passent donc par **XMLHttpRequest** (`envoyerPhotoApi` dans `services/api.js`). Les photos sont aussi réduites à 1200 px dans le téléphone avant l'envoi (`expo-image-manipulator`).
- Le jeton est envoyé **dans l'en-tête `Authorization: Bearer` ET dans le corps JSON (`jeton`)**, car l'hébergement EPHEC supprime l'en-tête Authorization.
- Fonctions natives utilisées : `expo-image-picker` (photos missions, profil, chat), `expo-location` (position automatique à l'ouverture), `react-native-maps` (choix d'adresse, zone approximative), `expo-notifications` (locales), `expo-haptics` (vibrations), `expo-clipboard`, `expo-secure-store`.
- **Candidatures sur l'API** (21/11) : candidater, accepter, refuser passent par `candidatures.php`. L'app se synchronise toutes les 10 s quand elle est ouverte (`INTERVALLE_SYNCHRO` dans `missions.js`) et dès qu'elle revient au premier plan (AppState) ; en arrière-plan iOS la met en pause → pour notifier app fermée il faudra les notifications push et envoie une notification locale pour une nouvelle candidature (client) ou une réponse (bricoleur). La simulation ne sert plus qu'en secours (mission d'exemple, pas de jeton, serveur injoignable).
- **Plus rien n'est simulé** (05/12) : tout vient de la base via l'API. Seul le paiement n'est pas une vraie transaction bancaire (enregistré en base, Stripe prévu). L'étape locale est gardée si elle est plus avancée que celle du serveur (`fusionner()` dans `missions.js`).
- `screens/mon-compte.js` (changer e-mail / mot de passe) est **simulé** et compare avec `utilisateur.motDePasse` gardé en mémoire (absent après réouverture de l'app) → à relier à l'API plus tard.

---

## 7. Back-end : hébergement, API, base

### Hébergement EPHEC (groupe mobile12)
- Site : **https://mobile12.mob23.ephec.be** — quota **50 Mo**.
- **FTP** : hôte `lpow.ephec.be`, port 21, utilisateur `mobile12`, **FTP simple** (le serveur ne gère pas TLS). Client : **FileZilla** (se déconnecte après quelques minutes → « Connexion rapide » pour se reconnecter). La racine `/` du FTP = dossier web (contient `standard_index.html`, `.ftpquota` à ne pas toucher).
- **phpMyAdmin** : https://lpow.ephec.be/phpMyAdmin/ — base `mobile12`, utilisateur `mobile12`, hôte `localhost` (accessible **seulement depuis le serveur**, donc l'app passe toujours par l'API).
- Les mots de passe (FTP, BDD) sont sur la page Moodle « Accès hébergement mobile12 » et dans `config.php`. **Ne jamais les écrire dans le code de l'app, sur Git ou en capture.**
- Ce sandbox ne peut pas joindre le serveur en ligne de commande (proxy) ; pour vérifier une réponse de l'API, ouvrir l'URL dans le navigateur.

### API PHP (`Code/bricoloc-api/` → envoyée dans `/api` du serveur)
| Fichier | Rôle |
|---|---|
| `config.php` | Accès BDD, `CLE_SECRETE` (signature des jetons), `DUREE_JETON` (30 jours), `CLE_RAPPORT`. **Privé.** |
| `commun.php` | `bdd()` (PDO, requêtes préparées), `repondre()`, `erreur()`, `lire_json()`, CORS, `creer_jeton()` / `verifier_jeton()` (HMAC-SHA256 : `id.expiration.signature` en base64), `utilisateur_connecte()` (cherche le jeton dans l'en-tête, puis le corps JSON, puis `$_POST['jeton']`), `utilisateur_public()` (sans mot de passe) |
| `inscription.php` | POST `{nom, email, mot_de_passe, role, quartier?, telephone?}` → mot de passe ≥ 8, e-mail unique, `password_hash` → `{ok, jeton, utilisateur}` |
| `connexion.php` | POST `{email, mot_de_passe}` → `password_verify` → `{ok, jeton, utilisateur}` ; message neutre « E-mail ou mot de passe incorrect » |
| `missions.php` | GET : missions ouvertes (`publiee`, `en_candidature`) avec description, durée, matériel, client, 1re photo, toutes les photos (`photos` séparées par `|`), nb de candidatures ; `?quartier=` ; `?id=` détail. POST (jeton, rôle client ou les_deux) : publier |
| `photos.php` | POST multipart (`photo`, `mission_id`, `jeton`) : vérifie propriétaire, 3 max, JPG/PNG, **réduit à 1200 px** (GD), range dans `api/uploads/missions/`, insère dans `Photo_Mission` avec l'URL complète |
| `candidatures.php` | POST (jeton) avec `action` : `candidater` {mission_id, message, disponibilite, tarif_propose} (bricoleur, mission ouverte, pas la sienne, doublon → 409, mission → `en_candidature`) ; `accepter` / `refuser` {candidature_id} (client propriétaire ; accepter = transaction : candidature acceptée, autres refusées, mission `acceptee` + `bricoleur_id`) ; `synchro` → `mes_missions` (toutes, avec candidatures) + `mes_candidatures` (missions où j'ai candidaté, avec ma candidature) |
| `push.php` | POST `{push_token}` : enregistre le jeton Expo du téléphone dans `Utilisateur.push_token` (retiré d'un autre compte qui l'aurait ; `null` à la déconnexion). L'envoi se fait par `envoyer_push()` dans `commun.php` (service Expo, timeout 5 s, échec noté dans `Journal_Erreur`) : appelé par `candidatures.php` (nouvelle candidature → client ; acceptée / refusée → bricoleur). Clé `cle` (`cand-<id>-nouvelle|acceptee|refusee`) dans les données pour éviter les doublons avec les notifications locales |
| `journal.php` | POST `{niveau: erreur|plantage|api, message, details, ecran, plateforme, version_app, utilisateur_id}` → table `Journal_Erreur` (max 300/h) |
| `rapport.php` | Page HTML du **rapport de bugs** (24 h, plus fréquents, 100 derniers), protégée par `?cle=CLE_RAPPORT` |
| `candidature_date.sql` | `ALTER TABLE Candidature ADD date_disponible DATETIME` : disponibilité précise choisie dans le calendrier (`components/calendrier.js`, grille du mois + heures 8h–20h, 60 jours max). L'ENUM `disponibilite` est déduit de la date par le serveur |
| `journal.sql` | Création de `Journal_Erreur` (déjà exécutée le 21/11) |
| `tester.html` | Page de test navigateur (connexion / publier / liste) — **à supprimer du serveur avant la remise finale** |
| `test.php` | Ancien test de connexion BDD — supprimé du serveur ; contient le mot de passe BDD en clair → **à supprimer aussi du Mac** |
| `README.md` | Description des fichiers |

Réponses toujours en JSON `{ "ok": true, ... }` ou `{ "ok": false, "erreur": "..." }` avec le bon code HTTP.

### Base MySQL `mobile12` (schéma v2 de la 2e soumission + journal)
Tables : `Utilisateur`, `Mission`, `Photo_Mission`, `Candidature`, `Paiement`, `Avis`, `Message`, `Favori`, `Notification`, **`Journal_Erreur`** (ajoutée le 21/11).
- `Utilisateur` : id, nom, email UNIQUE, mot_de_passe (**hash bcrypt, jamais en clair**), telephone, photo_profil, quartier, latitude, longitude, role ENUM(client, bricoleur, les_deux), note_moyenne (trigger `trg_avis_note_moyenne`), push_token, date_creation.
- `Mission` : id, client_id, bricoleur_id, titre, description, prix_propose, duree_estimee ENUM(moins_1h, environ_2h, demi_journee), materiel ENUM(fourni, a_apporter), quartier, adresse (exacte, jamais renvoyée dans le détail), latitude, longitude, statut ENUM(publiee, en_candidature, acceptee, en_cours, realisee, terminee, annulee), date_rendez_vous, date_creation.
- `Photo_Mission` (mission_id, url, ordre 1–3), `Candidature` (message ≤500, disponibilite ENUM(aujourdhui, demain, cette_semaine), tarif_propose, statut ENUM(en_attente, acceptee, refusee), UNIQUE mission+bricoleur), `Paiement` (UNIQUE mission, taux_commission 15.00, CHECK montant_bricoleur = total − commission, moyen_paiement, stripe_payment_id), `Avis` (auteur_id, destinataire_id, note 1–5, UNIQUE mission+auteur), `Message` (destinataire_id, type texte/image/systeme, image_url, lu).
- Fichier source : `~/Documents/Hackathon/Bricoloc/Base de données/Bricoloc_Schema_SQL_Groupe12_2.sql`.

### Comptes de test (effacés : vérifié dans la base le 27/12, voir point 31)
| id | E-mail | Mot de passe | Rôle |
|---|---|---|---|
| 1 | adnane1070@gmail.com | 123456789 | client (était Sophie Martin) |
| 2 | jaber1070@gmail.com | 123456789 | bricoleur (était Karim Benali) |
| 3 | julie.dubois@test.be | Bricoloc2026! | les_deux |
| 4 | yassine.elamrani@test.be | Bricoloc2026! | bricoleur |
| 5 | thomas.dupont@test.be | Bricoloc2026! | bricoleur |

⚠️ Modifier un mot de passe à la main dans phpMyAdmin ne marche pas (il faut un hash bcrypt). Créer plutôt un compte depuis l'app, ou mettre un hash généré par `password_hash()`.

---

## 8. Historique de ce qui a été fait

### Avant la séance 3
- Choix React Native / Expo, JS. Direction design « Chaleureuse », puis alignement complet sur le PDF UI/UX du groupe (plan en 7 étapes : design system, connexion/rôles, accueil, parcours client, parcours bricoleur, mes missions/chat/profil, demandes perso).
- Mode jour/nuit, vibrations, recherche/tri/filtres, fermeture du clavier, géolocalisation automatique, choix d'adresse sur carte, messagerie, notifications locales, photo de profil, Mon compte, Ma zone, Mon rôle, profil public, onglets Infos/Avis.
- **2e soumission du cours** (04/11) : Pitch, UI/UX (avec 6 captures), schéma SQL v2 (9 tables), Entité/Relation v2 (15 relations), PDF des changements. Commission 15 % harmonisée.
- **Livrable séance 2** (07/11) : zip du code, « Référentiel technique » et « Méthodologie et choix » (dans `Documentation/`). Ces documents disent : données en mémoire, API prévue en séance 3, testé sur iPhone + appareil Android externe, Claude utilisé comme outil (Claude Code dans WebStorm).

### Séances du 20 et 21/11 (reprise après PC cassé, puis séance 3)
1. Projet restauré depuis le zip dans `Code/bricoloc`, `npm install`, Expo Go OK.
2. FTP FileZilla configuré ; base testée en ligne (« Connexion OK — 5 utilisateurs »).
3. API créée et en ligne : config, commun, inscription, connexion, missions, tester.html. Testée : connexion, publication (mission id 8 « Monter une étagère »), liste.
4. Bug corrigé : l'hébergement retirait l'en-tête Authorization → jeton aussi dans le corps.
5. App : connexion / inscription réelles, jeton dans SecureStore, déconnexion, erreurs serveur affichées, mot de passe ≥ 8.
6. Passage SDK 57 → **58** (Expo Go mis à jour).
7. Accueil et publication reliés à l'API ; tirer pour actualiser ; logs `[API] ...` dans le terminal Expo. **Validé** : publication avec le compte client, visible avec le compte bricoleur.
8. Envoi des **photos** de mission (photos.php) et **journal des bugs** (journal.php, rapport.php, table créée, écran « Oups »).

9. **Candidatures sur l'API** (`candidatures.php` : candidater / accepter / refuser / synchro), synchro toutes les 10 s + au retour au premier plan, notifications locales sans doublon.
10. **Notifications push** (`push.php`, `envoyer_push()` dans commun.php, projet lié à expo.dev : compte `adn1070`, projectId dans app.json).
11. **Calendrier précis** de disponibilité (jour + heure) : `components/calendrier.js`, colonne `Candidature.date_disponible` (ajoutée le 21/11).
12. **Bug photos corrigé** : le `fetch` d'Expo SDK 58 refusait les fichiers → envoi par XMLHttpRequest + réduction 1200 px dans le téléphone. Validé sur iPhone.
13. **V1 Android** : `app.json` (nom « Brico Loc », `be.bricoloc.app`, version 1.0.0 / versionCode 1, icônes et splash générés depuis le logo), `eas.json` (preview = APK, production = app-bundle). Keystore Android créé sur les serveurs EAS. Premier build APK lancé le 21/11 (build 16492cc2).

14. **Livrable final préparé** (21/11) : `Bricoloc/Livrable final/` contient `Brico-Loc-v1.0.0.apk` (113 Mo, signé EAS) et `Bricoloc_Document_Technique_Groupe12.pdf` (17 p.), généré depuis `source-document/document-technique.html` avec Chrome headless (modifier le HTML puis régénérer). Captures faites dans le simulateur iOS.
15. **iPhone (Xcode, compte Apple gratuit, équipe KRK46RTCN2)** : compilation dans `~/Developer/bricoloc-ios` (copie HORS iCloud : le dossier Documents est synchronisé par iCloud, qui crée des doublons « fichier 2 » et casse la compilation iOS). L'app expire après 7 jours ; push désactivé (entitlement `aps-environment` retiré, non autorisé en compte gratuit).

16. **Version web pour les tests du groupe** (23/11) : https://bricoloc.expo.app (EAS Hosting, compte `adn1070`). Fichiers `.web.js` : `components/carte.web.js` (OpenStreetMap), `components/choix-lieu.web.js` (liste des quartiers), `services/session.web.js` (localStorage). **Remettre à jour le site** : copier `src/` vers `~/Developer/bricoloc-ios` (rsync, hors iCloud), puis `npx expo export --platform web`, `node scripts/marque-web.mjs dist` (titre « Brico Loc », logo d'écran d'accueil, manifest) et `EAS_NO_VCS=1 npx eas-cli deploy --prod`. ⚠️ Ne pas utiliser `src/app/+html.js` : en SDK 58 il supprime les scripts de la page (site blanc). Sur le web, `TouchableWithoutFeedback` + `Keyboard.dismiss` volait le focus des champs → `disabled={Platform.OS === 'web'}` ; `Alert.alert` est remplacé par les fenêtres du navigateur (`utils/alerte-web.js`). (Un lien Expo Go via EAS Update existe aussi : canal `expo-go`, mais Adnane préfère le lien web.) Rappel : pour le prof, le livrable reste l'APK.

17. **Chat réel** (05/12) : `bricoloc-api/messages.php` (synchro / envoyer / lu / photo ; une conversation = une mission avec bricoleur accepté ; seuls ces 2 utilisateurs y ont accès ; push au destinataire ; photos dans `api/uploads/messages/`). App : `main-app.js` synchronise toutes les 5 s + au retour au premier plan, envoi optimiste, notification des nouveaux messages (clé `msg-<id>`), conversations de démonstration seulement si non connecté. `services/api.js` : `envoyerFichierApi()` commun (photos de mission et du chat ; Blob sur le web). Table `Message` du schéma v2.

18. **Plus aucune simulation** (05/12) : missions d'exemple, faux bricoleurs, minuteries `DELAIS`, faux historique, conversations et réponses automatiques supprimés. Nouveaux fichiers API : `suivi.php` (rdv / commencer / terminer / payer / avis) et `profil.php` (zone, rôle, photo, e-mail, mot de passe). `candidatures.php` synchro renvoie aussi `date_rendez_vous`, le paiement et les avis. Le paiement est enregistré en base sans vraie transaction (Stripe en mode test prévu).
19. **Modes distincts** (05/12) : barre du bas différente (client : Accueil / Mes missions / « + » ; bricoleur : Trouver / Mes travaux), accueil client dédié (`screens/accueil-client.js`), pastille de mode (`components/pastille-mode.js`).

20. **Retours de test du groupe** (06/12) : chat (pas de zoom iPhone, barre du bas cachée dans le chat et quand le clavier est ouvert — `hooks/use-clavier.js`, coches grises/bleues selon `lu`), suivi (le client garde ses actions même en mode bricoleur, rendez-vous fixable par les deux, encadré « prochaine étape »), **profil public** (`screens/profil-public.js`, `utilisateurs.php` action voir), **bricoleurs favoris** (`screens/favoris.js`, table `Favori_Bricoleur`), **conditions générales** (`components/conditions.js`, case obligatoire à l'inscription, `Utilisateur.date_cgu`). SQL : `favoris_cgu.sql` (exécuté). `vider_donnees.sql` = vider toutes les données (DELETE, pas TRUNCATE, pour ne pas réutiliser les id).
21. **Mises à jour à distance des iPhone (EAS Update)** (10/12) : dans `~/Developer/bricoloc-ios/ios/BricoLoc/Supporting/Expo.plist` (hors Git) : `EXUpdatesEnabled` true, canal `iphone`, runtime `1.0.0`. Publier une modification sans rebrancher : copier `src/` vers `~/Developer/bricoloc-ios` (rsync), puis dans ce dossier `EAS_NO_VCS=1 EAS_PROJECT_ROOT=$PWD npx eas-cli update --channel iphone --platform ios --environment preview --message "..." --non-interactive`. L'app la prend au 2e lancement (ou au 1er si elle arrive en moins de 3 s). Un nouveau module natif / une nouvelle permission = réinstaller depuis Xcode. Compte Apple gratuit : app valable 7 jours, pas de push. ⚠️ Le 10/12 les mises à jour ne marchaient pas : `expo-updates` était dans package.json mais `pod install` n'avait pas été relancé (module absent de l'app). Corrigé (`cd ios && LANG=en_US.UTF-8 pod install`, puis réinstallation des 3 iPhone le 10/12). Après tout ajout de module natif : `pod install` + rebuild. Limite du compte gratuit : **3 iPhone** (Soukaina, Coumba, « iPhone du A ») — celui d'Adnane ne peut plus être ajouté.

22. **Documents d'examen** (10/12) : `~/Documents/Hackathon/Bricoloc/Examen/` (hors Git) contient 3 PDF — `Bricoloc_Examen_1_Recapitulatif`, `_2_Justification_Choix` (techno, vibrations, notifications, sécurité, design, questions d'oral), `_3_Base_Donnees_Stockage` (conception, tables, contraintes, où sont les données). Sources HTML + `style.css` dans `Examen/source/` ; régénérer avec Chrome headless (`--headless=new --no-pdf-header-footer --print-to-pdf=...`). Le 16/12 : mis à jour (identité, mot de passe oublié, 26 écrans, 16 fichiers PHP) + **présentation orale** (consignes du prof : 5 min — concept, démo, IA, difficultés, bilan — + 5 min de questions) : `_4_Presentation_Diapos` (8 diapos 16:9, captures dans `source/images/`) et `_5_Preparation_Orale` (script minuté ~640 mots réparti par rôle, check-list démo, exemples d'erreurs de l'IA, questions-réponses). Points relevés : `expo-clipboard` installé mais pas utilisé ; tables `Favori` (missions) et `Notification` pas utilisées par l'API ; les coordonnées GPS exactes des missions sont renvoyées par `missions.php` (à arrondir côté serveur).

23. **Vérification d'identité** (10/12) : carte d'identité (recto + verso) obligatoire pour publier, candidater, accepter/refuser, suivre une mission et écrire dans le chat ; connexion, inscription et consultation restent libres. App : `screens/carte-identite.js` (Profil → ligne « Carte d'identité », et section en haut de Mon compte), `exigerIdentite()` dans `utilisateur.js` (alerte + bouton « Vérifier maintenant »), écrans protégés `publier` / `ma-candidature` dans `main-app.js`. Serveur : `identite.sql`, `profil.php` actions `identite` et `moi`, `exiger_identite()` dans `commun.php`, `identites.php` (contrôle par l'équipe, clé CLE_RAPPORT). Vérification **automatique** dès que les 2 faces sont reçues (pas de lecture de la carte : prévu avec itsme / un service KYC) ; l'équipe peut refuser ensuite.

24. **Écran de chargement et mot de passe oublié** (14/12) : `components/ecran-chargement.js` (logo + barre orange, fondu, au moins 1,4 s ; remplace l'ancien splash bleu d'Expo retiré de `_layout.js`). `screens/mot-de-passe-oublie.js` en 3 étapes (e-mail → code à 6 chiffres vérifié → nouveau mot de passe, connecté directement), lien sous le champ mot de passe. Serveur : `mot_de_passe_oublie.php` (actions demander / verifier / changer ; code hashé, 15 min, 5 essais, 1 envoi par minute, réponse neutre), `envoyer_email()` dans `commun.php` (mail() du serveur), colonnes `mdp_code`, `mdp_code_expire`, `mdp_code_essais` (`mot_de_passe_oublie.sql`, exécuté). ⚠️ Le serveur de l'école accepte l'envoi mais **les e-mails n'arrivent pas** (bloqués par Gmail) : accepté tel quel par Adnane (pas de Brevo : le compte Brevo connecté est celui de GenixCook). Le code est hashé en base : on ne peut pas le relire pour une démo. Site publié, iPhone pas encore mis à jour (eas update à faire à la fin).

25. **Relecture complète du code** (16/12) — corrigé :
    - **Prix convenu** : à l'acceptation, le tarif proposé par le bricoleur devient `Mission.prix_propose` (avant, le paiement ignorait ce tarif). Le client voit le tarif proposé sur chaque candidature.
    - **Annuler une mission** (client, tant qu'aucun bricoleur n'est accepté) : `missions.php` action `annuler`, statut `annulee` affiché « Annulée » (avant, `annulee` s'affichait « Terminée »).
    - **Avis réciproques** : le bricoleur peut maintenant noter le client (`evaluation.js` sert aux deux).
    - **Téléphone** facultatif dans Mon compte ; partagé seulement entre le client et le bricoleur accepté (`candidatures.php` synchro). WhatsApp et le bouton d'appel du chat utilisent ce numéro (plus de faux numéro d'exemple).
    - **Vie privée** : positions des missions arrondies (~500 m) dans `missions.php` et pour les candidats non acceptés ; cercle de 600 m sur la carte.
    - **Favoris (cœur)** : enregistrés dans le téléphone par compte (`lireFavoris` / `sauverFavoris` dans `services/session*.js`), partagés entre l'accueil et le détail.
    - Badge « N candidatures » juste pour les missions des autres (`nombreCandidatures()`), badge « Candidature envoyée », message d'accueil vide adapté aux filtres.
    - Plus d'écran blanc : `components/introuvable.js` (mission ou conversation introuvable / en chargement).
    - API : délai max 15 s, session expirée (401) → retour à la connexion (`definirSessionExpiree`).
    - Publier : plus de double publication (bouton bloqué pendant l'envoi), prix ≤ 5 000 €, titre ≤ 100 caractères (aussi vérifié par le serveur).
    - Clavier iPhone : `automaticallyAdjustKeyboardInsets` sur les formulaires. Site web sur ordinateur : app centrée, 560 px max (`_layout.js`).
    - Chat relié à sa mission par l'id (et plus par le titre). Textes harmonisés en « tu ». Règles du mot de passe identiques partout (8 caractères).
    - Supprimé : restes du modèle Expo (`app/explore.tsx` = page `/explore` sur le site, fichiers `.ts/.tsx` jamais utilisés), code mort `aLAcceptation`. Lint : 0 erreur.

26. **Paiement réservé, note du client, textes légaux** (22/12) :
    - **Paiement réservé (séquestre)** : rendez-vous fixé → le client **réserve** (`suivi.php` action `reserver`, `Paiement.statut_paiement = 'reserve'`) → le bricoleur ne peut démarrer que si c'est réservé → fin du travail → le client **confirme** (action `liberer`, statut `paye`). Sans réponse, versement automatique **3 jours** après `Mission.date_fin_travail` (`liberer_paiements_echus()` dans `commun.php`, vérifié à chaque synchro ; pas de tâche planifiée sur l'hébergement). Le client peut annuler avant le début (action `annuler`, statut `rembourse`). `payer` reste pour les missions commencées avant. Toujours **simulé** (l'app l'affiche ; Stripe prévu). Litiges : voir le point 30.
    - App : `paiement.js` a 3 modes (reserver / liberer / payer), `paiementReserve()` dans `data/missions.js`, `JOURS_LIBERATION` dans `data/config.js` (même valeur que dans `commun.php`).
    - SQL : `paiement_reserve.sql` (exécuté le 22/12), 4 fichiers PHP envoyés et site publié le 22/12. iPhone et APK pas encore mis à jour.
    - **Note du client** visible par le bricoleur sur l'accueil et le détail (`components/note-client.js`, champs `client_note` / `client_nb_avis`).
    - **Textes légaux** : `data/documents-legaux.js` (conditions, confidentialité, mentions), affichés par `components/conditions.js`. Accès : case de l'inscription, bas de l'écran de connexion, Profil → Informations légales.
    - Tester le PHP sans PHP sur le Mac : `@php-wasm/cli` + `mysql-memory-server` (npm, dans un dossier temporaire).
    - ⚠️ iCloud retire des fichiers de `node_modules` dans `Documents` : lancer Expo depuis `~/Developer/bricoloc-ios` (`npx expo start --go`) après rsync de `src/`.
27. **GitHub** (21/12) : dépôt privé `Adn1070/bricoloc-groupe12` (app + `serveur-api/` = copie de `../bricoloc-api` sans config.php + `documents/`). Recopier l'API dans `serveur-api/` à chaque changement.
28. **Portfolio final** (23/12) : `Examen/Bricoloc_Portfolio_Groupe12.pdf` (24 p., copie dans `Livrable final/`), sur la structure du rapport d'un groupe de l'année passée ; source `Examen/source/6-portfolio.html` (images dans `source/images/portfolio/`), à régénérer avec Chrome headless. Documents d'examen 1, 2, 3 et 5 mis à jour avec le paiement réservé. Le `Document_Technique` (21/11) et les diapos PDF n° 4 sont dépassés (remplacés par le portfolio et le Canva).

29. **Oral en dialogue** (23/12) : script du document 5 réécrit en rebonds de 2-3 phrases (621 mots, 5 min, temps de parole équilibré, chacun parle app + technique). Canva passé à 8 diapos (ajout « Pourquoi nous avons fait ces choix »), numérotées selon les 5 points du mail du prof, script dans les notes du présentateur.

30. **Gestion des litiges** (23/12) : quand le travail a commencé et que l'argent est encore réservé, le client peut **signaler un problème** (motif, explication, photo facultative). `Paiement.statut_paiement` passe à `litige` : plus de versement automatique après 3 jours. Le bricoleur donne sa version (une fois), puis l'équipe tranche sur `litiges_equipe.php?cle=CLE_RAPPORT` : payer (mission `terminee`) ou rembourser (mission `annulee`). Si les deux s'arrangent, le client paie lui-même (`suivi.php` action `liberer`).
    - Serveur : `litige.sql` (table `Litige`, à exécuter AVANT d'envoyer les PHP), `litige.php` (signaler / repondre / photo), `litiges_equipe.php`, `trancher_litige()` dans `commun.php`. Le paiement et le litige ne sont plus envoyés aux candidats non retenus (`candidatures.php`).
    - App : `screens/litige.js` (signaler ou répondre selon le rôle), `components/carte-litige.js` (dans le suivi), `litigeOuvert()` et `MOTIFS_LITIGE` dans `data/missions.js`, `notifierLitiges()` dans `missions.js`. Conditions générales v1.2, confidentialité v1.3.
    - Mis en ligne le 27/12 (SQL exécuté, 5 fichiers PHP envoyés, site publié). Reste : test avec deux comptes, APK, iPhone.
    - Limites : décision manuelle, pas de partage du montant.

31. **Dossier de remise** (27/12) : `remise 3 janvier/` (README = consigne du prof point par point, reste à faire, relecture par membre) + le document technique final (29 p.). Le portfolio est devenu ce document : ajout des librairies, de la fiche store, des données collectées, des comptes de test et de l'installation (source `Examen/source/6-portfolio.html`). Comptes de test créés par Adnane le 27/12 (client `test123@gmail.com`, bricoleur `test12@gmail.com`, voir page 29 du PDF) ; étiquette rouge retirée. APK à recompiler (celui du 21/11 est dépassé) ; il dépasse 100 Mo, donc pas dans Git.

32. **Test complet et version 1.1.0** (27/12) : 110 tests du serveur sur une copie locale (`@php-wasm/cli` + `mysql-memory-server`), puis parcours joué dans l'app web avec deux comptes locaux (identité, publication avec photo, candidature, rendez-vous, réservation, litige avec photo et décision, confirmation, avis, chat). Corrigé : la zone devenait « undefined » et les distances disparaissaient après l'envoi de la carte d'identité (`sansVides()` dans `appliquerProfil`, `utilisateur.js`) ; rendez-vous caché sur une mission finie ou annulée ; libellé 4 étoiles « Très bien ! ». `app.json` : 1.1.0 / versionCode 2 (⚠️ ne PAS changer la version dans `~/Developer/bricoloc-ios/app.json` : les iPhone reçoivent leurs mises à jour sur le runtime 1.0.0). APK compilé depuis `~/Developer/bricoloc-apk` (clone hors iCloud) : `npx eas-cli build -p android --profile preview`.
33. **Test Android dans l'émulateur et test en ligne** (27/12) : parcours complet joué en ligne avec les deux comptes de test (site web), puis dans l'APK sur un émulateur Android 13 installé sur le Mac (Java 17 Homebrew, SDK dans `~/Library/Android/sdk`, AVD `bricoloc_test`), relié à la copie locale du serveur (hosts + certificat de test + `adb reverse`). Trouvé et corrigé :
    - **APK qui plantait à l'ouverture** : R8 (activé par le modèle SDK 58) cassait WorkManager → `expo-build-properties` avec `enableMinifyInReleaseBuilds: false` dans `app.json`.
    - **EAS : 429 Too Many Requests chez Maven Central** → `plugins/depots-maven-locaux.js` (les modules Expo sont pris dans `node_modules`, plus cherchés en ligne).
    - Calendrier décalé sur Android (dimanche à la ligne) → cases à 14,28 %.
    - Photo du chat refusée avec PHP 8.5 (avertissement `imagedestroy()` avant le JSON) → appel retiré de `messages.php`, `photos.php`, `profil.php` (à renvoyer par FTP par sécurité).
    - Formulaire de connexion pas vidé à la déconnexion → vidé.
    - Résultats détaillés pour le groupe : `remise 3 janvier/resultats-tests.md` (PAS dans le PDF du prof, demandé par Adnane).
34. **Mise en page du document technique** (28/12) : PDF de remise et Google Doc du groupe ont la même structure (32 p. depuis le 29/12) : page de garde, table des matières cliquable, un chapitre par page, sous-parties numérotées (3.1, 4.1…). Ce sont deux versions séparées : toute correction se fait dans les deux (`Examen/source/6-portfolio.html` + le Google Doc).
35. **Suppression du compte, support et FAQ — version 1.2.0** (28/12) :
    - **Supprimer son compte** : Profil → Mon compte (tout en bas) → `screens/supprimer-compte.js` (mot de passe + confirmation). Serveur : `compte.php`. Refusé (409) s'il y a une mission `acceptee` / `en_cours` / `realisee`. Le compte est **anonymisé**, pas effacé (le `ON DELETE CASCADE` détruirait l'historique de l'autre personne) : nom « Compte supprimé », e-mail libéré, photos et carte d'identité effacées du serveur, missions ouvertes annulées, messages supprimés. `compte_supprime()` (commun.php) refuse un ancien jeton (401).
    - **Support** : `support.php` (app : envoyer / liste / vu, 5 demandes par jour) et `support_equipe.php?cle=CLE_RAPPORT` (l'équipe répond, une réponse par demande). La réponse s'affiche dans l'app (les e-mails du serveur n'arrivent pas). `screens/support.js`.
    - **FAQ** : textes dans `data/faq.js`, affichés par `components/faq.js` (Profil → Aide et support, et lien « Aide » de l'écran de connexion). Mettre à jour la FAQ si une règle change.
    - SQL : `support_compte.sql` (`Utilisateur.date_suppression`, table `Demande_Support`), à exécuter AVANT d'envoyer les PHP. Conditions v1.3, confidentialité v1.4. Bouton rouge : variante `danger` de `components/bouton.js`.
    - Mis en ligne le 28/12 (SQL, 5 fichiers PHP, site). iPhone : mise à jour abandonnée pour la remise (les 7 jours du compte Apple gratuit sont passés, décision d'Adnane le 28/12). Ne plus la proposer ; plus tard, il faudra réinstaller depuis Xcode.
    - L'APK est en pièce jointe d'une **Release GitHub** (trop lourd pour Git).
    - ⚠️ Ne pas supprimer les deux comptes de test de la remise : c'est définitif.
    - **Touche retour d'Android** (`hooks/use-retour-android.js`) : écran précédent, puis accueil, puis on quitte l'app. Avant, elle quittait l'app depuis n'importe quel écran (vu dans l'APK).
36. **Vidéo de démonstration et APK corrigé** (29/12) :
    - **Deux vidéos** (sans son, explications à l'écran) dans `Examen/` et dans la Release GitHub, pas dans Git : `Bricoloc_Video_Demo_oral.mp4` (1 min 45, pour les 1 min 50 de démo du script) et `Bricoloc_Video_Demo_complete.mp4` (3 min 49 : but de l'app, inscription, paiement réservé, litige). Filmées dans le simulateur iPhone sur une copie locale du serveur, comptes fictifs.
    - **Écran de chargement** : `StyleSheet.absoluteFillObject` n'existe plus dans React Native 0.88, un deuxième logo apparaissait sous la page de connexion au lancement (le site n'était pas touché). Remplacé par `position: 'absolute'` + `top/right/bottom/left: 0`. APK recompilé : toujours 1.2.0, **versionCode 4**.
    - **Oral devant le jury : 15 janvier 2027** (dernier examen d'Adnane).
37. **Corrections de la relecture — version 1.2.1 / versionCode 5** (29/12) :
    - **Tarif d'une candidature limité à 5 000 €** (99 999 € donnait une erreur 500) : `candidatures.php` (renvoyé par FTP le 29/12) et `ma-candidature.js`. Constantes partagées dans `data/config.js` : `PRIX_MAX`, `AGE_CLIENT` (16), `AGE_BRICOLEUR` (18), `ageMinimum(role)`.
    - **Boutons Apple / Google / Facebook retirés** de `app/index.js`.
    - **Âge minimum** : 16 ans client, 18 ans bricoleur. Case à l'inscription, qui se décoche si l'âge demandé change. L'âge est déclaré, pas vérifié.
    - **Accidents et travaux interdits** (gaz, électricité, toiture) : conditions v1.4 (sections 8 et 9), FAQ (thème « La sécurité », 15 questions). L'app ne bloque pas ces missions automatiquement.
    - **Document technique : 32 pages**. Nouvelle page 23 (captures aide, support, suppression du compte) : à partir du chapitre 6, tout est décalé d'une page (stores p. 28, données p. 29, comptes de test p. 30). PDF et Google Doc à jour.
    - Vidéos de démonstration : scène d'inscription refilmée sans les boutons.
38. **Date de naissance à l'inscription — version 1.2.2 / versionCode 6** (29/12) :
    - Champ JJ/MM/AAAA dans `app/index.js` (barres automatiques, `utils/dates.js`), comme TaskRabbit et Airbnb. Tapée plutôt que choisie dans un calendrier : on la connaît par cœur.
    - Serveur : `date_naissance.sql` (`Utilisateur.date_naissance`, à exécuter AVANT d'envoyer les PHP), `exiger_age()` dans `commun.php` (16 ans client, 18 ans bricoleur), appelée par `inscription.php` et par le changement de rôle de `profil.php`. Obligatoire pour un nouveau compte ; vide pour les anciens comptes, qui marchent comme avant.
    - Renvoyée seulement à son propriétaire (Mon compte, non modifiable) et visible par l'équipe dans `identites.php`. Effacée par `compte.php`.
    - Les APK 1.2.1 et plus anciens ne peuvent plus créer de compte une fois le serveur à jour (la connexion marche toujours).
    - Android : clavier qui cachait les champs (`KeyboardAvoidingView` dans `_layout.js`) et jour carré du calendrier corrigés.
    - Mis en ligne le 30/12 (SQL la veille, 5 fichiers PHP, site). Les refus d'âge et de date absente ont été vérifiés sur le vrai serveur.
    - ⚠️ **FTP sur un mauvais Wi-Fi** : un envoi bloqué laisse un fichier de **0 octet** sur le serveur, donc une API en panne (arrivé le 29/12 avec `commun.php`). Changer de réseau (partage de connexion) et renvoyer. Après une reconnexion, FileZilla revient à la racine `/` : rouvrir `/api` avant d'envoyer.
    - Conditions v1.5, confidentialité v1.5. Scène d'inscription des deux vidéos refilmée.

39. **Schéma du parcours dans le document technique** (01/01/2027) : page 6, « le chemin d'une mission » en 8 étapes (client / bricoleur / équipe), à la place des deux listes. SVG dans `6-portfolio.html` ; même image `source/images/portfolio/parcours-mission.png` dans le Google Doc. Toujours 32 pages.

### Commits Git
```
1c7d8b4 Envoi des photos de mission et journal des bugs
43c606e Passage au SDK 58, connexion et missions reliées à l'API PHP
3939d88 Avant étape 7 : améliorations profil et messages
8d2e889 Étape 6 UI/UX : mes missions, chat et profil
bbf0c33 Étape 5 UI/UX : parcours bricoleur
```

---

## 9. État actuel et à vérifier tout de suite

- [ ] **Envoyer par FTP dans `/api`** : `commun.php`, `missions.php`, `photos.php`, `journal.php`, `rapport.php`, **`config.php`** (contient `CLE_RAPPORT`). Peut-être déjà fait par Adnane — vérifier sur https://mobile12.mob23.ephec.be/api/missions.php que chaque mission a un champ `photos`.
- [ ] Tester : publier une mission **avec photo** (log `[API] Photo envoyée : https://...`), la voir avec l'autre compte ; ouvrir le rapport de bugs (`rapport.php?cle=` + la valeur de `CLE_RAPPORT` dans config.php).
- [ ] Si `photos.php` échoue : vérifier que PHP peut créer `api/uploads/missions/` (sinon créer le dossier dans FileZilla) et la taille maximale d'upload du serveur.

---

## 10. Ce qu'il reste à faire (par priorité)

### Aujourd'hui (séance 3)
1. **Finir le parcours principal sur l'API** (priorité du prof) :
   - `candidatures.php` : candidater (bricoleur), lister les candidatures d'une mission, accepter / refuser (client) → mettre à jour `Mission.statut` et `bricoleur_id`.
   - Relier `ma-candidature`, `mission-detail-client` (Accepter/Refuser), `mes-missions` à l'API ; garder la simulation seulement en secours.
   - Ensuite si le temps : statut de mission (en cours / réalisée / terminée), avis, messages.
2. **Tester et corriger** sur iPhone et Android (émulateur), en suivant Reproduire → Comprendre → Valider, et en regardant `rapport.php`.
3. **Compiler la V1 Android avec EAS** (✅ config faite, build lancé le 21/11) — reste : clé Google Maps Android (carte grise sans elle), Firebase pour les push Android :
   - `npm install -g eas-cli`, `eas login` (compte expo.dev gratuit à créer par Adnane), `eas build:configure`.
   - `app.json` : `name: "Brico Loc"`, `version: "1.0.0"`, `android.package: "be.bricoloc.app"`, `android.versionCode: 1`, `ios.bundleIdentifier: "be.bricoloc.app"`, icône et splash aux couleurs du design system (le splash est encore bleu `#208AEF` du modèle Expo, l'icône adaptive `#E6F4FE`), textes des permissions en français (déjà présents pour localisation, photos, caméra), clé Google Maps Android.
   - `eas build -p android --profile preview` → **APK**, puis **installation de contrôle** sur un Android (émulateur ou téléphone).
   - iPhone : nécessite un compte Apple Developer (~99 €/an) pour TestFlight ; sinon `npx expo run:ios` avec Xcode et un Apple ID gratuit (7 jours). À présenter comme « prévu ».
4. **Fiche store + démo finale** : nom, description courte (80 car.) et longue, catégorie (Maison / Lifestyle), icône 512 px, 4–5 captures, politique de confidentialité (données : e-mail, position, photos), mentions de la commission ; déroulé de démo de 3 min (connexion client → publier avec photo → connexion bricoleur → voir la mission → candidater → client accepte → montrer phpMyAdmin et le rapport de bugs).

### Plus tard
- Notifications **push** réelles (jeton Expo dans `Utilisateur.push_token`, envoi depuis PHP via le service Expo ; `eas init` pour le projectId ; Android push = build compilé).
- **Stripe** en mode test pour le paiement (calcul de la commission côté serveur).
- Relier « Mon compte », photo de profil, favoris, avis, messages à l'API.
- Nettoyage final : supprimer `tester.html` du serveur, `test.php` du Mac, `Code/package-lock.json`.
- Versions natives pures (SwiftUI puis Kotlin) : projet bonus, après l'app compilée.

---

## 11. Documents à mettre à jour avec ce qui a été fait en séance 3
- **Référentiel technique** : ajouter l'API PHP réelle (fichiers, jetons HMAC, requêtes préparées, bcrypt), SecureStore, envoi de photos, journal des bugs, SDK 58, émulateur Android.
- **Méthodologie et choix** — problèmes réels rencontrés et solutions :
  - Expo Go mis à jour en SDK 58 → app incompatible → passage du projet en SDK 58.
  - En-tête Authorization supprimé par l'hébergement → jeton aussi dans le corps de la requête.
  - Mot de passe saisi en clair dans phpMyAdmin → connexion impossible → hash bcrypt.
  - Terminal ouvert dans le mauvais dossier → erreurs npm/git → `cd bricoloc` / réglage du dossier de départ.
  - Dossier du projet déplacé lors d'un rangement → restauration depuis le zip (importance des sauvegardes et de Git).
  - FTP non chiffré et identifiants sensibles → secrets uniquement dans config.php, jamais dans l'app ni sur Git.
  - Journal des bugs ajouté pour suivre les erreurs sur téléphone (méthode Reproduire / Comprendre / Valider).
- Documents de référence du cours dans le projet claude.ai « Cours BAC3 » : `claude/b3043ec-mobile-technology.md`, `claude/bricoloc-uiux-plan.md`, `claude/bricoloc-api-backend.md`.
