<?php
// =============================================================
// messages.php — Le chat entre un client et un bricoleur, à propos d'une mission
//
// Une conversation = une mission + deux personnes (le client et un bricoleur).
//  - Avant l'acceptation : un bricoleur peut écrire au client d'une mission ouverte
//    pour poser ses questions ; le client répond à ceux qui lui ont écrit ou ont candidaté.
//  - Après l'acceptation : le client et le bricoleur accepté continuent à discuter.
// Seules ces deux personnes peuvent lire et écrire leurs messages.
//
// POST JSON avec « action » :
//   synchro   {}                                        → mes conversations + leurs messages
//   envoyer   { mission_id, texte, destinataire_id? }   → nouveau message texte
//   lu        { mission_id, autre_id? }                 → marque mes messages reçus comme lus
// POST formulaire (fichier) :
//   action=photo, mission_id, destinataire_id?, photo, jeton → nouveau message image
// destinataire_id : obligatoire pour le client (à qui il répond) ; pour un bricoleur, c'est toujours le client.
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Méthode non prise en charge', 405);
}

$moi = utilisateur_connecte();
$d = lire_json();
$action = $d['action'] ?? ($_POST['action'] ?? '');
// Écrire (texte ou photo) : identité vérifiée obligatoire ; lire reste libre
if (in_array($action, ['envoyer', 'photo'], true)) exiger_identite($moi);

// Vérifie que je peux écrire dans cette conversation et renvoie la mission avec « autre_id ».
// Sinon : erreur 403 / 404 / 409.
function mission_du_chat($mission_id, $moi, $destinataire_id) {
    $req = bdd()->prepare('SELECT id, titre, client_id, bricoleur_id, statut FROM Mission WHERE id = ?');
    $req->execute([(int)$mission_id]);
    $m = $req->fetch();
    if (!$m) erreur('Mission introuvable', 404);
    $client = (int)$m['client_id'];
    $accepte = $m['bricoleur_id'] ? (int)$m['bricoleur_id'] : null;

    if ($client === $moi) {
        // Le client : écrit au bricoleur accepté, à un candidat, ou à quelqu'un qui lui a déjà écrit
        $autre = (int)$destinataire_id ?: $accepte;
        if (!$autre || $autre === $moi) erreur('Destinataire manquant', 400);
        if ($autre !== $accepte) {
            $req = bdd()->prepare(
                'SELECT 1 FROM Candidature WHERE mission_id = ? AND bricoleur_id = ?
                 UNION SELECT 1 FROM Message WHERE mission_id = ? AND expediteur_id = ? AND destinataire_id = ?'
            );
            $req->execute([$m['id'], $autre, $m['id'], $autre, $moi]);
            if (!$req->fetch()) erreur("Cette personne n'a pas contacté ta mission", 403);
        }
    } else {
        // Un bricoleur : écrit toujours au client. Autorisé si la mission est ouverte,
        // s'il est le bricoleur accepté, ou s'il discute déjà de cette mission.
        $autre = $client;
        $ouverte = in_array($m['statut'], ['publiee', 'en_candidature'], true);
        if (!$ouverte && $accepte !== $moi) {
            $req = bdd()->prepare('SELECT 1 FROM Message WHERE mission_id = ? AND (expediteur_id = ? OR destinataire_id = ?) LIMIT 1');
            $req->execute([$m['id'], $moi, $moi]);
            if (!$req->fetch()) erreur("Cette mission n'est plus ouverte aux questions", 409);
        }
    }
    if (compte_supprime($autre)) erreur('Cette personne a supprimé son compte', 409);
    $m['autre_id'] = $autre;
    return $m;
}

// Enregistre un message, prévient l'autre personne par push, renvoie le message créé
function enregistrer_message($m, $moi, $type, $contenu, $image_url) {
    bdd()->prepare(
        'INSERT INTO Message (mission_id, expediteur_id, destinataire_id, type, contenu, image_url)
         VALUES (?, ?, ?, ?, ?, ?)'
    )->execute([$m['id'], $moi, $m['autre_id'], $type, $contenu, $image_url]);
    $id = (int)bdd()->lastInsertId();

    $u = utilisateur_public($moi);
    envoyer_push(
        $m['autre_id'],
        $u['nom'] ?? 'Bricoloc',
        $type === 'image' ? '📷 Photo' : mb_substr((string)$contenu, 0, 120),
        ['cle' => "msg-$id", 'ecran' => 'chat', 'missionIdServeur' => (int)$m['id'], 'autreIdServeur' => $moi]
    );

    $req = bdd()->prepare('SELECT * FROM Message WHERE id = ?');
    $req->execute([$id]);
    return $req->fetch();
}

// ---------- Synchronisation : conversations + messages ----------
if ($action === 'synchro') {
    $conversations = []; // clé « mission-autre »

    // 1. Missions avec un bricoleur accepté dont je suis le client ou le bricoleur (même sans message)
    $req = bdd()->prepare(
        'SELECT m.id AS mission_id, m.titre, m.client_id, m.bricoleur_id, c.nom AS client_nom, b.nom AS bricoleur_nom
         FROM Mission m
         JOIN Utilisateur c ON c.id = m.client_id
         JOIN Utilisateur b ON b.id = m.bricoleur_id
         WHERE m.bricoleur_id IS NOT NULL AND (m.client_id = ? OR m.bricoleur_id = ?)
         ORDER BY m.date_creation DESC'
    );
    $req->execute([$moi, $moi]);
    foreach ($req->fetchAll() as $c) {
        $suisClient = (int)$c['client_id'] === $moi;
        $autre = $suisClient ? (int)$c['bricoleur_id'] : (int)$c['client_id'];
        $conversations[$c['mission_id'] . '-' . $autre] = [
            'mission_id' => (int)$c['mission_id'],
            'titre' => $c['titre'],
            'autre_id' => $autre,
            'autre_nom' => $suisClient ? $c['bricoleur_nom'] : $c['client_nom'],
            'messages' => [],
        ];
    }

    // 2. Les 500 derniers messages où je suis expéditeur ou destinataire (questions comprises)
    $req = bdd()->prepare(
        'SELECT msg.id, msg.mission_id, msg.expediteur_id, msg.destinataire_id, msg.type, msg.contenu,
                msg.image_url, msg.lu, msg.date_envoi, m.titre,
                IF(msg.expediteur_id = ?, d.nom, e.nom) AS autre_nom
         FROM Message msg
         JOIN Mission m ON m.id = msg.mission_id
         JOIN Utilisateur e ON e.id = msg.expediteur_id
         JOIN Utilisateur d ON d.id = msg.destinataire_id
         WHERE msg.expediteur_id = ? OR msg.destinataire_id = ?
         ORDER BY msg.date_envoi DESC, msg.id DESC LIMIT 500'
    );
    $req->execute([$moi, $moi, $moi]);
    foreach (array_reverse($req->fetchAll()) as $msg) {
        $autre = (int)$msg['expediteur_id'] === $moi ? (int)$msg['destinataire_id'] : (int)$msg['expediteur_id'];
        $cle = $msg['mission_id'] . '-' . $autre;
        if (!isset($conversations[$cle])) {
            $conversations[$cle] = [
                'mission_id' => (int)$msg['mission_id'],
                'titre' => $msg['titre'],
                'autre_id' => $autre,
                'autre_nom' => $msg['autre_nom'],
                'messages' => [],
            ];
        }
        unset($msg['titre'], $msg['autre_nom']);
        $conversations[$cle]['messages'][] = $msg;
    }

    // Les conversations avec le message le plus récent en premier
    $liste = array_values($conversations);
    usort($liste, function ($a, $b) {
        $da = $a['messages'] ? end($a['messages'])['date_envoi'] : '';
        $db = $b['messages'] ? end($b['messages'])['date_envoi'] : '';
        return strcmp($db, $da);
    });
    repondre(['ok' => true, 'conversations' => $liste]);
}

// ---------- Envoyer un message texte ----------
if ($action === 'envoyer') {
    $m = mission_du_chat($d['mission_id'] ?? 0, $moi, $d['destinataire_id'] ?? 0);
    $texte = trim($d['texte'] ?? '');
    if ($texte === '') erreur('Message vide');
    $longueur = function_exists('mb_strlen') ? mb_strlen($texte) : strlen($texte);
    if ($longueur > 2000) erreur('Message trop long (2000 caractères maximum)');

    $message = enregistrer_message($m, $moi, 'texte', $texte, null);
    repondre(['ok' => true, 'message' => $message], 201);
}

// ---------- Marquer comme lus ----------
if ($action === 'lu') {
    $mission_id = (int)($d['mission_id'] ?? 0);
    $autre = (int)($d['autre_id'] ?? 0);
    // Seulement MES messages reçus : pas besoin d'autre vérification
    if ($autre) {
        bdd()->prepare('UPDATE Message SET lu = 1 WHERE mission_id = ? AND destinataire_id = ? AND expediteur_id = ? AND lu = 0')
            ->execute([$mission_id, $moi, $autre]);
    } else {
        bdd()->prepare('UPDATE Message SET lu = 1 WHERE mission_id = ? AND destinataire_id = ? AND lu = 0')
            ->execute([$mission_id, $moi]);
    }
    repondre(['ok' => true]);
}

// ---------- Envoyer une photo (formulaire avec fichier) ----------
if ($action === 'photo') {
    $m = mission_du_chat($_POST['mission_id'] ?? 0, $moi, $_POST['destinataire_id'] ?? 0);
    if (empty($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
        erreur('Photo manquante ou trop lourde');
    }
    $tmp = $_FILES['photo']['tmp_name'];
    $infos = @getimagesize($tmp);
    if (!$infos || !in_array($infos[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG], true)) {
        erreur('Format accepté : JPG ou PNG');
    }

    $dossier = __DIR__ . '/uploads/messages';
    if (!is_dir($dossier) && !mkdir($dossier, 0755, true)) {
        erreur('Impossible de créer le dossier des photos sur le serveur', 500);
    }
    $nom = $m['id'] . '_' . bin2hex(random_bytes(6)) . '.jpg';
    $chemin = $dossier . '/' . $nom;

    // Réduction à 1200 px de large (comme les photos de mission)
    $enregistre = false;
    if (function_exists('imagecreatefromstring')) {
        $image = @imagecreatefromstring(file_get_contents($tmp));
        if ($image) {
            if (imagesx($image) > 1200) $image = imagescale($image, 1200);
            $enregistre = imagejpeg($image, $chemin, 80);
        }
    }
    if (!$enregistre && !move_uploaded_file($tmp, $chemin)) {
        erreur("Impossible d'enregistrer la photo", 500);
    }

    // Adresse publique de la photo (même méthode que photos.php)
    $url = 'https://' . $_SERVER['HTTP_HOST'] . rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/uploads/messages/' . $nom;

    $message = enregistrer_message($m, $moi, 'image', null, $url);
    repondre(['ok' => true, 'message' => $message], 201);
}

erreur('Action inconnue', 400);
