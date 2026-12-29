<?php
// =============================================================
// commun.php — Fonctions partagées par tous les fichiers de l'API
// Chaque fichier de l'API commence par : require 'commun.php';
// =============================================================

// Sécurité : ce fichier ne doit pas être ouvert directement
if (basename($_SERVER['SCRIPT_FILENAME']) === 'commun.php') {
    http_response_code(403);
    exit;
}

require __DIR__ . '/config.php';

// Toutes les réponses sont en JSON (le format que l'app sait lire)
header('Content-Type: application/json; charset=utf-8');
// Autorise les appels venant d'ailleurs (utile pour tester depuis un navigateur)
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

// Envoie une réponse JSON et arrête le script
function repondre($donnees, $code = 200) {
    http_response_code($code);
    echo json_encode($donnees, JSON_UNESCAPED_UNICODE);
    exit;
}

// Envoie une erreur JSON avec un message lisible
function erreur($message, $code = 400) {
    repondre(['ok' => false, 'erreur' => $message], $code);
}

// Connexion à la base (une seule fois par appel)
function bdd() {
    static $pdo = null;
    if ($pdo === null) {
        try {
            $pdo = new PDO(
                'mysql:host=' . BDD_HOTE . ';dbname=' . BDD_NOM . ';charset=utf8mb4',
                BDD_UTILISATEUR,
                BDD_MOT_DE_PASSE,
                [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,      // les erreurs SQL deviennent des exceptions
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, // résultats sous forme de tableau clé => valeur
                ]
            );
        } catch (PDOException $e) {
            erreur('Base de données indisponible', 500);
        }
    }
    return $pdo;
}

// Lit le corps JSON envoyé par l'app (pour les requêtes POST)
function lire_json() {
    $donnees = json_decode(file_get_contents('php://input'), true);
    return is_array($donnees) ? $donnees : [];
}

// Crée un jeton de connexion signé : id utilisateur + date d'expiration + signature
function creer_jeton($utilisateur_id) {
    $contenu = $utilisateur_id . '.' . (time() + DUREE_JETON);
    $signature = hash_hmac('sha256', $contenu, CLE_SECRETE);
    return base64_encode($contenu . '.' . $signature);
}

// Vérifie le jeton envoyé par l'app et renvoie l'id de l'utilisateur, sinon null
function verifier_jeton($jeton) {
    $decode = base64_decode($jeton, true);
    if (!$decode) return null;
    $parties = explode('.', $decode);
    if (count($parties) !== 3) return null;
    [$id, $expiration, $signature] = $parties;
    $attendu = hash_hmac('sha256', $id . '.' . $expiration, CLE_SECRETE);
    if (!hash_equals($attendu, $signature)) return null; // jeton modifié ou faux
    if ((int)$expiration < time()) return null;          // jeton expiré
    return (int)$id;
}

// Oblige l'utilisateur à être connecté et renvoie son id
// L'app envoie l'en-tête :  Authorization: Bearer <jeton>
function utilisateur_connecte() {
    $entete = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!$entete && function_exists('getallheaders')) {
        foreach (getallheaders() as $nom => $valeur) {
            if (strtolower($nom) === 'authorization') $entete = $valeur;
        }
    }
    $jeton = null;
    if (preg_match('/Bearer\s+(\S+)/', $entete, $m)) {
        $jeton = $m[1];
    }
    // Secours : certains hébergements suppriment l'en-tête Authorization.
    // Dans ce cas l'app peut aussi envoyer le jeton dans le corps JSON (« jeton »).
    if (!$jeton) {
        $corps = json_decode(file_get_contents('php://input'), true);
        $jeton = $corps['jeton'] ?? null;
    }
    // Envoi de fichier (photo) : le jeton arrive comme champ de formulaire
    if (!$jeton && !empty($_POST['jeton'])) {
        $jeton = $_POST['jeton'];
    }
    if (!$jeton) {
        erreur('Connexion requise', 401);
    }
    $id = verifier_jeton($jeton);
    if (!$id) {
        erreur('Session expirée, reconnecte-toi', 401);
    }
    // Un jeton reste valable 30 jours : on vérifie que le compte n'a pas été supprimé entre-temps
    if (compte_supprime($id)) {
        erreur("Ce compte n'existe plus", 401);
    }
    return $id;
}

// true si ce compte a été supprimé par son propriétaire (voir compte.php)
function compte_supprime($id) {
    try {
        $req = bdd()->prepare('SELECT date_suppression FROM Utilisateur WHERE id = ?');
        $req->execute([$id]);
        $ligne = $req->fetch();
        return !$ligne || $ligne['date_suppression'] !== null;
    } catch (Throwable $e) {
        return false; // support_compte.sql pas encore exécuté : on ne bloque pas
    }
}

// Envoie un e-mail texte (UTF-8) depuis le serveur. Renvoie true si le serveur accepte l'envoi.
function envoyer_email($destinataire, $sujet, $texte) {
    $entetes = "From: Brico Loc <noreply@mobile12.mob23.ephec.be>\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: 8bit";
    return @mail($destinataire, mb_encode_mimeheader($sujet, 'UTF-8'), $texte, $entetes);
}

// Envoie une notification push au téléphone d'un utilisateur, via le service gratuit d'Expo.
// Si l'utilisateur n'a pas de jeton push (ou si l'envoi échoue), on ne bloque jamais la réponse de l'API.
// $donnees : infos lues par l'app quand on touche la notification (écran, mission…)
function envoyer_push($utilisateur_id, $titre, $texte, $donnees = []) {
    try {
        $req = bdd()->prepare('SELECT push_token FROM Utilisateur WHERE id = ?');
        $req->execute([$utilisateur_id]);
        $jeton_push = $req->fetchColumn();
        if (!$jeton_push) return false;

        $message = json_encode([
            'to' => $jeton_push,
            'title' => $titre,
            'body' => $texte,
            'data' => $donnees + ['source' => 'push'],
            'sound' => 'default',
            'channelId' => 'default',
        ], JSON_UNESCAPED_UNICODE);

        $url = 'https://exp.host/--/api/v2/push/send';
        $entetes = ['Content-Type: application/json', 'Accept: application/json'];
        if (function_exists('curl_init')) {
            $c = curl_init($url);
            curl_setopt_array($c, [
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => $message,
                CURLOPT_HTTPHEADER => $entetes,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 5, // on n'attend pas plus de 5 secondes
            ]);
            $reponse = curl_exec($c);
            $erreur = curl_error($c);
            curl_close($c);
        } else {
            // Secours si l'extension curl n'est pas installée sur l'hébergement
            $contexte = stream_context_create(['http' => [
                'method' => 'POST',
                'header' => implode("\r\n", $entetes),
                'content' => $message,
                'timeout' => 5,
            ]]);
            $reponse = @file_get_contents($url, false, $contexte);
            $erreur = $reponse === false ? 'file_get_contents a échoué' : '';
        }

        // Échec : noté dans le journal des bugs (visible dans rapport.php)
        if ($erreur || strpos((string)$reponse, '"status":"error"') !== false) {
            bdd()->prepare(
                "INSERT INTO Journal_Erreur (niveau, message, details, utilisateur_id) VALUES ('api', ?, ?, ?)"
            )->execute(['Notification push non envoyée', substr($erreur ?: (string)$reponse, 0, 1000), $utilisateur_id]);
            return false;
        }
        return true;
    } catch (Throwable $e) {
        return false;
    }
}

// Envoie la même notification push à plusieurs téléphones en une seule requête (par paquets de 100,
// la limite du service Expo). Utilisé pour prévenir les bricoleurs d'une nouvelle mission.
function envoyer_push_groupe($jetons_push, $titre, $texte, $donnees = []) {
    try {
        foreach (array_chunk(array_values(array_unique($jetons_push)), 100) as $paquet) {
            $messages = array_map(function ($jeton) use ($titre, $texte, $donnees) {
                return [
                    'to' => $jeton,
                    'title' => $titre,
                    'body' => $texte,
                    'data' => $donnees + ['source' => 'push'],
                    'sound' => 'default',
                    'channelId' => 'default',
                ];
            }, $paquet);
            $corps = json_encode($messages, JSON_UNESCAPED_UNICODE);
            $entetes = ['Content-Type: application/json', 'Accept: application/json'];
            $url = 'https://exp.host/--/api/v2/push/send';
            if (function_exists('curl_init')) {
                $c = curl_init($url);
                curl_setopt_array($c, [
                    CURLOPT_POST => true,
                    CURLOPT_POSTFIELDS => $corps,
                    CURLOPT_HTTPHEADER => $entetes,
                    CURLOPT_RETURNTRANSFER => true,
                    CURLOPT_TIMEOUT => 5,
                ]);
                curl_exec($c);
                curl_close($c);
            } else {
                @file_get_contents($url, false, stream_context_create(['http' => [
                    'method' => 'POST',
                    'header' => implode("\r\n", $entetes),
                    'content' => $corps,
                    'timeout' => 5,
                ]]));
            }
        }
    } catch (Throwable $e) {
        // Une notification ratée ne bloque jamais la publication
    }
}

// Âge minimum : 16 ans pour un client, 18 ans dès qu'on travaille comme bricoleur
// (mêmes valeurs que dans src/data/config.js)
const AGE_CLIENT = 16;
const AGE_BRICOLEUR = 18;

// Âge en années à partir d'une date « 2001-05-14 » (null si la date n'existe pas)
function age_depuis($naissance) {
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', (string)$naissance, $m)) return null;
    if (!checkdate((int)$m[2], (int)$m[3], (int)$m[1])) return null; // ex. 31 février
    $bruxelles = new DateTimeZone('Europe/Brussels');
    $ecart = (new DateTime($naissance, $bruxelles))->diff(new DateTime('today', $bruxelles));
    return $ecart->invert ? -1 : $ecart->y; // -1 = date dans le futur
}

// Arrête la requête si la personne est trop jeune pour ce rôle
function exiger_age($naissance, $role) {
    $age = age_depuis($naissance);
    if ($age === null || $age < 0 || $age > 120) erreur('Date de naissance invalide');
    if ($age < AGE_CLIENT) erreur('Il faut avoir au moins ' . AGE_CLIENT . ' ans pour utiliser Brico Loc', 403);
    if ($role !== 'client' && $age < AGE_BRICOLEUR) {
        erreur('Il faut avoir au moins ' . AGE_BRICOLEUR . ' ans pour être bricoleur', 403);
    }
}

// Renvoie un utilisateur sans son mot de passe (on ne l'envoie JAMAIS à l'app)
function utilisateur_public($id) {
    $req = bdd()->prepare(
        'SELECT id, nom, email, telephone, date_naissance, photo_profil, quartier, latitude, longitude,
                role, note_moyenne, date_creation
         FROM Utilisateur WHERE id = ?'
    );
    $req->execute([$id]);
    $u = $req->fetch();
    if (!$u) return null;
    // Vérification d'identité : seulement l'état (les photos de la carte ne sont jamais renvoyées)
    try {
        $req = bdd()->prepare(
            'SELECT identite_statut, identite_recto IS NOT NULL AS identite_recto_ok,
                    identite_verso IS NOT NULL AS identite_verso_ok
             FROM Utilisateur WHERE id = ?'
        );
        $req->execute([$id]);
        $u += $req->fetch() ?: [];
    } catch (Throwable $e) {
        // Colonnes pas encore créées (identite.sql pas exécuté) : on continue sans
    }
    return $u;
}

// Actions liées aux missions (publier, candidater, accepter, suivi, chat) :
// carte d'identité vérifiée obligatoire. Sinon : erreur 403.
function exiger_identite($id) {
    try {
        $req = bdd()->prepare('SELECT identite_statut FROM Utilisateur WHERE id = ?');
        $req->execute([$id]);
        $statut = $req->fetchColumn();
    } catch (Throwable $e) {
        return; // identite.sql pas encore exécuté : on ne bloque pas
    }
    if ($statut !== 'verifiee') {
        erreur("Vérifie d'abord ton identité : Profil → Mon compte → Carte d'identité.", 403);
    }
}

// =============================================================
// Paiement réservé (voir suivi.php)
// =============================================================

// Jours laissés au client pour confirmer le travail ; ensuite le paiement part tout seul
const JOURS_LIBERATION = 3;

// Prévient le bricoleur que son paiement est versé
function prevenir_paiement($mission_id) {
    $req = bdd()->prepare(
        'SELECT m.titre, m.bricoleur_id, p.montant_bricoleur
         FROM Mission m JOIN Paiement p ON p.mission_id = m.id WHERE m.id = ?'
    );
    $req->execute([$mission_id]);
    $m = $req->fetch();
    if (!$m) return;
    envoyer_push(
        (int)$m['bricoleur_id'],
        'Paiement reçu',
        number_format((float)$m['montant_bricoleur'], 2, ',', ' ') . ' € pour « ' . $m['titre'] . ' »',
        ['cle' => 'suivi-' . $mission_id . '-paye', 'ecran' => 'paiement-recu', 'missionIdServeur' => (int)$mission_id]
    );
}

// Verse l'argent réservé et termine la mission, en une seule requête (les deux changent ensemble).
// Renvoie false si c'était déjà fait : impossible de payer deux fois.
function liberer_paiement($mission_id) {
    $req = bdd()->prepare(
        "UPDATE Paiement p JOIN Mission m ON m.id = p.mission_id
         SET p.statut_paiement = 'paye', p.date_paiement = NOW(), m.statut = 'terminee'
         WHERE m.id = ? AND m.statut = 'realisee' AND p.statut_paiement = 'reserve'"
    );
    $req->execute([$mission_id]);
    if ($req->rowCount() === 0) return false;
    prevenir_paiement($mission_id);
    return true;
}

// Mes missions dont le client n'a pas confirmé à temps : le paiement est libéré.
// (L'hébergement n'a pas de tâche planifiée : on vérifie à chaque synchro de l'app.)
function liberer_paiements_echus($utilisateur_id) {
    $req = bdd()->prepare(
        "SELECT m.id FROM Mission m JOIN Paiement p ON p.mission_id = m.id
         WHERE m.statut = 'realisee' AND p.statut_paiement = 'reserve'
           AND m.date_fin_travail < NOW() - INTERVAL " . JOURS_LIBERATION . " DAY
           AND (m.client_id = ? OR m.bricoleur_id = ?)"
    );
    $req->execute([$utilisateur_id, $utilisateur_id]);
    foreach ($req->fetchAll(PDO::FETCH_COLUMN) as $id) liberer_paiement((int)$id);
}

// Termine un litige ouvert : 'paye' (argent versé au bricoleur) ou 'rembourse' (argent rendu au client).
// Une seule requête change le litige, le paiement et la mission ensemble.
// Renvoie false s'il n'y a pas (ou plus) de litige ouvert : impossible de trancher deux fois.
function trancher_litige($mission_id, $decision, $note) {
    $payer = $decision === 'paye';
    $req = bdd()->prepare(
        "UPDATE Litige l JOIN Paiement p ON p.mission_id = l.mission_id JOIN Mission m ON m.id = l.mission_id
         SET l.statut = ?, l.note_decision = ?, l.date_decision = NOW(),
             p.statut_paiement = ?, p.date_paiement = " . ($payer ? 'NOW()' : 'NULL') . ", m.statut = ?
         WHERE l.mission_id = ? AND l.statut = 'ouvert' AND p.statut_paiement = 'litige'"
    );
    $req->execute([$decision, $note ?: null, $decision, $payer ? 'terminee' : 'annulee', $mission_id]);
    if ($req->rowCount() === 0) return false;

    // Les deux personnes sont prévenues
    $req = bdd()->prepare('SELECT titre, client_id, bricoleur_id FROM Mission WHERE id = ?');
    $req->execute([$mission_id]);
    $m = $req->fetch();
    foreach ([$m['client_id'], $m['bricoleur_id']] as $id) {
        envoyer_push(
            (int)$id,
            'Litige terminé',
            '« ' . $m['titre'] . ' » : ' . ($payer ? 'le bricoleur est payé' : 'le client est remboursé'),
            ['cle' => 'litige-' . $mission_id . '-' . $decision, 'ecran' => 'suivi', 'missionIdServeur' => (int)$mission_id]
        );
    }
    return true;
}
