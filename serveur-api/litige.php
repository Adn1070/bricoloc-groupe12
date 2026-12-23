<?php
// =============================================================
// litige.php — Signaler un problème sur une mission
//
// POST JSON (jeton) avec « action » et « mission_id » :
//   signaler { motif, description } → client : l'argent réservé reste bloqué (plus de versement automatique)
//   repondre { texte }              → bricoleur : donne sa version (une seule fois)
// POST formulaire (fichier) :
//   action=photo, mission_id, photo, jeton → client : ajoute une photo comme preuve
//
// L'équipe tranche ensuite sur litiges_equipe.php (payer le bricoleur ou rembourser le client).
// Si le client et le bricoleur s'arrangent, le client confirme le travail (suivi.php, action « liberer »).
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Méthode non prise en charge', 405);
}

$moi = utilisateur_connecte();
$d = lire_json();
$action = $d['action'] ?? ($_POST['action'] ?? '');
exiger_identite($moi);

$req = bdd()->prepare(
    'SELECT m.id, m.titre, m.client_id, m.bricoleur_id, m.statut, p.statut_paiement, l.statut AS litige, l.reponse, l.photo_url
     FROM Mission m
     LEFT JOIN Paiement p ON p.mission_id = m.id
     LEFT JOIN Litige l ON l.mission_id = m.id
     WHERE m.id = ?'
);
$req->execute([(int)($d['mission_id'] ?? $_POST['mission_id'] ?? 0)]);
$m = $req->fetch();
if (!$m) erreur('Mission introuvable', 404);
$estClient = (int)$m['client_id'] === $moi;
$estBricoleur = (int)$m['bricoleur_id'] === $moi;
if (!$estClient && !$estBricoleur) erreur("Ce n'est pas ta mission", 403);

// Texte obligatoire : entre 10 et 500 caractères
function texte_litige($texte) {
    $texte = trim((string)$texte);
    $longueur = function_exists('mb_strlen') ? mb_strlen($texte) : strlen($texte);
    if ($longueur < 10) erreur('Explique en quelques mots (10 caractères minimum)');
    if ($longueur > 500) erreur('Texte trop long (500 caractères maximum)');
    return $texte;
}

// Prévient l'autre personne (l'écran de suivi montre le litige)
function prevenir_litige($m, $destinataire, $titre, $texte, $cle) {
    envoyer_push((int)$destinataire, $titre, $texte, [
        'cle' => 'litige-' . $m['id'] . '-' . $cle,
        'ecran' => 'suivi',
        'missionIdServeur' => (int)$m['id'],
    ]);
}

// ---------- Signaler (client) ----------
if ($action === 'signaler') {
    if (!$estClient) erreur('Seul le client peut signaler un problème', 403);
    if ($m['litige']) erreur('Un problème a déjà été signalé pour cette mission', 409);
    if (!in_array($m['statut'], ['en_cours', 'realisee'], true) || $m['statut_paiement'] !== 'reserve') {
        erreur("Un problème se signale quand le travail a commencé et que l'argent est encore bloqué", 409);
    }
    $motif = $d['motif'] ?? '';
    if (!in_array($motif, ['pas_fini', 'mal_fait', 'absent', 'degats', 'autre'], true)) erreur('Choisis un motif');
    $description = texte_litige($d['description'] ?? '');

    // Transaction : l'argent passe « en litige » ET le problème est enregistré, ou rien ne change.
    // Si le paiement vient d'être versé (3 jours passés), rowCount = 0 et on arrête tout.
    $pdo = bdd();
    $pdo->beginTransaction();
    try {
        $req = $pdo->prepare("UPDATE Paiement SET statut_paiement = 'litige' WHERE mission_id = ? AND statut_paiement = 'reserve'");
        $req->execute([$m['id']]);
        $bloque = $req->rowCount() === 1;
        if ($bloque) {
            $pdo->prepare('INSERT INTO Litige (mission_id, motif, description) VALUES (?, ?, ?)')
                ->execute([$m['id'], $motif, $description]);
            $pdo->commit();
        } else {
            $pdo->rollBack();
        }
    } catch (PDOException $e) {
        $pdo->rollBack();
        erreur("Impossible d'enregistrer le problème", 500);
    }
    if (!$bloque) erreur('Le paiement a déjà été versé', 409);

    prevenir_litige($m, $m['bricoleur_id'], 'Problème signalé', 'Le client a signalé un problème sur « ' . $m['titre'] . ' » : donne ta version', 'ouvert');
    repondre(['ok' => true], 201);
}

// Les actions suivantes demandent un litige encore ouvert
if (in_array($action, ['repondre', 'photo'], true) && $m['litige'] !== 'ouvert') {
    erreur("Il n'y a pas de litige ouvert sur cette mission", 409);
}

// ---------- Répondre (bricoleur) ----------
if ($action === 'repondre') {
    if (!$estBricoleur) erreur('Seul le bricoleur peut répondre', 403);
    $texte = texte_litige($d['texte'] ?? '');
    $req = bdd()->prepare("UPDATE Litige SET reponse = ?, date_reponse = NOW() WHERE mission_id = ? AND statut = 'ouvert' AND reponse IS NULL");
    $req->execute([$texte, $m['id']]);
    if ($req->rowCount() !== 1) erreur('Tu as déjà répondu', 409);
    prevenir_litige($m, $m['client_id'], 'Réponse du bricoleur', 'Le bricoleur a donné sa version pour « ' . $m['titre'] . ' »', 'reponse');
    repondre(['ok' => true]);
}

// ---------- Photo (client, une seule) ----------
if ($action === 'photo') {
    if (!$estClient) erreur('Seul le client peut ajouter une photo', 403);
    if ($m['photo_url']) erreur('Une photo a déjà été ajoutée', 409);
    if (empty($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) erreur('Photo manquante ou trop lourde');
    $tmp = $_FILES['photo']['tmp_name'];
    $infos = @getimagesize($tmp);
    if (!$infos || !in_array($infos[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG], true)) erreur('Format accepté : JPG ou PNG');

    $dossier = __DIR__ . '/uploads/litiges';
    if (!is_dir($dossier) && !mkdir($dossier, 0755, true)) erreur('Impossible de créer le dossier des photos sur le serveur', 500);
    if (!file_exists($dossier . '/index.html')) file_put_contents($dossier . '/index.html', ''); // pas de liste des fichiers
    // Nom impossible à deviner (32 caractères au hasard)
    $nom = $m['id'] . '_' . bin2hex(random_bytes(16)) . '.jpg';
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
    if (!$enregistre && !move_uploaded_file($tmp, $chemin)) erreur("Impossible d'enregistrer la photo", 500);

    $url = 'https://' . $_SERVER['HTTP_HOST'] . rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/uploads/litiges/' . $nom;
    bdd()->prepare('UPDATE Litige SET photo_url = ? WHERE mission_id = ?')->execute([$url, $m['id']]);
    repondre(['ok' => true, 'url' => $url], 201);
}

erreur('Action inconnue', 400);
