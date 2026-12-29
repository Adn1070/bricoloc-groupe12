<?php
// =============================================================
// profil.php — Modifier son profil (table Utilisateur)
//
// POST JSON (jeton) avec « action » :
//   modifier      { quartier?, latitude?, longitude?, role?, telephone?, nom? }
//   supprimer_photo {}
//   email         { email, mot_de_passe }            → mot de passe actuel obligatoire
//   mot_de_passe  { ancien, nouveau }                 → ancien vérifié, nouveau ≥ 8 caractères
// POST formulaire (fichier) :
//   action=photo, photo, jeton                        → nouvelle photo de profil
// Réponse : { ok, utilisateur } (profil à jour, sans mot de passe)
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Méthode non prise en charge', 405);
}

$moi = utilisateur_connecte();
$d = lire_json();
$action = $d['action'] ?? ($_POST['action'] ?? '');

// Vérifie le mot de passe actuel (haché en bcrypt dans la base)
function verifier_mot_de_passe($id, $mot_de_passe) {
    $req = bdd()->prepare('SELECT mot_de_passe FROM Utilisateur WHERE id = ?');
    $req->execute([$id]);
    $hash = $req->fetchColumn();
    if (!$hash || !password_verify((string)$mot_de_passe, $hash)) {
        erreur('Mot de passe actuel incorrect', 403);
    }
}

// ---------- Infos du profil ----------
// ---------- Mon profil à jour (relu à l'ouverture de l'app) ----------
if ($action === 'moi') {
    repondre(['ok' => true, 'utilisateur' => utilisateur_public($moi)]);
}

if ($action === 'modifier') {
    $champs = [];
    $valeurs = [];
    if (array_key_exists('quartier', $d)) {
        $champs[] = 'quartier = ?';
        $valeurs[] = trim((string)$d['quartier']) ?: null;
    }
    if (array_key_exists('latitude', $d) && array_key_exists('longitude', $d)) {
        $champs[] = 'latitude = ?';
        $valeurs[] = $d['latitude'] !== null ? (float)$d['latitude'] : null;
        $champs[] = 'longitude = ?';
        $valeurs[] = $d['longitude'] !== null ? (float)$d['longitude'] : null;
    }
    if (array_key_exists('role', $d)) {
        if (!in_array($d['role'], ['client', 'bricoleur', 'les_deux'], true)) erreur('Rôle invalide');
        // Devenir bricoleur demande 18 ans (date inconnue = compte créé avant cette règle)
        $req = bdd()->prepare('SELECT date_naissance FROM Utilisateur WHERE id = ?');
        $req->execute([$moi]);
        $naissance = $req->fetchColumn();
        if ($naissance) exiger_age($naissance, $d['role']);
        $champs[] = 'role = ?';
        $valeurs[] = $d['role'];
    }
    if (array_key_exists('telephone', $d)) {
        $champs[] = 'telephone = ?';
        $tel = trim((string)$d['telephone']);
        // Numéro facultatif : chiffres, espaces, + au début (ex. +32 470 12 34 56)
        if ($tel !== '' && !preg_match('/^\+?[0-9 ]{8,20}$/', $tel)) erreur('Numéro de téléphone invalide');
        $valeurs[] = $tel ?: null;
    }
    if (array_key_exists('nom', $d)) {
        $nom = trim((string)$d['nom']);
        if ($nom === '') erreur('Le nom ne peut pas être vide');
        $champs[] = 'nom = ?';
        $valeurs[] = $nom;
    }
    if (!$champs) erreur('Rien à modifier');
    $valeurs[] = $moi;
    bdd()->prepare('UPDATE Utilisateur SET ' . implode(', ', $champs) . ' WHERE id = ?')->execute($valeurs);
    repondre(['ok' => true, 'utilisateur' => utilisateur_public($moi)]);
}

// ---------- Supprimer la photo ----------
if ($action === 'supprimer_photo') {
    bdd()->prepare('UPDATE Utilisateur SET photo_profil = NULL WHERE id = ?')->execute([$moi]);
    repondre(['ok' => true, 'utilisateur' => utilisateur_public($moi)]);
}

// ---------- Changer d'e-mail ----------
if ($action === 'email') {
    verifier_mot_de_passe($moi, $d['mot_de_passe'] ?? '');
    $email = strtolower(trim($d['email'] ?? ''));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) erreur('Adresse e-mail invalide');
    try {
        bdd()->prepare('UPDATE Utilisateur SET email = ? WHERE id = ?')->execute([$email, $moi]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') erreur('Cette adresse e-mail est déjà utilisée', 409);
        throw $e;
    }
    repondre(['ok' => true, 'utilisateur' => utilisateur_public($moi)]);
}

// ---------- Changer de mot de passe ----------
if ($action === 'mot_de_passe') {
    verifier_mot_de_passe($moi, $d['ancien'] ?? '');
    $nouveau = (string)($d['nouveau'] ?? '');
    if (strlen($nouveau) < 8) erreur('Le nouveau mot de passe doit faire au moins 8 caractères');
    bdd()->prepare('UPDATE Utilisateur SET mot_de_passe = ? WHERE id = ?')
        ->execute([password_hash($nouveau, PASSWORD_DEFAULT), $moi]);
    repondre(['ok' => true, 'utilisateur' => utilisateur_public($moi)]);
}

// ---------- Photo de profil (formulaire avec fichier) ----------
if ($action === 'photo') {
    if (empty($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
        erreur('Photo manquante ou trop lourde');
    }
    $tmp = $_FILES['photo']['tmp_name'];
    $infos = @getimagesize($tmp);
    if (!$infos || !in_array($infos[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG], true)) {
        erreur('Format accepté : JPG ou PNG');
    }
    $dossier = __DIR__ . '/uploads/profils';
    if (!is_dir($dossier) && !mkdir($dossier, 0755, true)) {
        erreur('Impossible de créer le dossier des photos sur le serveur', 500);
    }
    $nom = $moi . '_' . bin2hex(random_bytes(6)) . '.jpg';
    $chemin = $dossier . '/' . $nom;

    // Photo de profil réduite à 600 px (affichée en petit)
    $enregistre = false;
    if (function_exists('imagecreatefromstring')) {
        $image = @imagecreatefromstring(file_get_contents($tmp));
        if ($image) {
            if (imagesx($image) > 600) $image = imagescale($image, 600);
            $enregistre = imagejpeg($image, $chemin, 82);
        }
    }
    if (!$enregistre && !move_uploaded_file($tmp, $chemin)) {
        erreur("Impossible d'enregistrer la photo", 500);
    }
    $url = 'https://' . $_SERVER['HTTP_HOST'] . rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/uploads/profils/' . $nom;
    bdd()->prepare('UPDATE Utilisateur SET photo_profil = ? WHERE id = ?')->execute([$url, $moi]);
    repondre(['ok' => true, 'utilisateur' => utilisateur_public($moi)]);
}

// ---------- Carte d'identité (formulaire avec fichier, face = recto | verso) ----------
// Les photos vont dans uploads/identites/, fermé au public par un .htaccess :
// personne ne peut les ouvrir avec une adresse, seul identites.php (protégé par la clé) les affiche.
if ($action === 'identite') {
    $face = $_POST['face'] ?? '';
    if (!in_array($face, ['recto', 'verso'], true)) erreur('Face de la carte invalide');
    if (empty($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
        erreur('Photo manquante ou trop lourde');
    }
    $tmp = $_FILES['photo']['tmp_name'];
    $infos = @getimagesize($tmp);
    if (!$infos || !in_array($infos[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG], true)) {
        erreur('Format accepté : JPG ou PNG');
    }
    // Photo trop petite = carte illisible
    if ($infos[0] < 400 && $infos[1] < 400) erreur('Photo trop petite : prends la carte en entier, bien nette');

    $dossier = __DIR__ . '/uploads/identites';
    if (!is_dir($dossier) && !mkdir($dossier, 0750, true)) {
        erreur('Impossible de créer le dossier sur le serveur', 500);
    }
    // Dossier interdit en lecture depuis internet (Apache 2.2 et 2.4)
    if (!file_exists($dossier . '/.htaccess')) {
        file_put_contents(
            $dossier . '/.htaccess',
            "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Deny from all\n</IfModule>\nOptions -Indexes\n"
        );
        file_put_contents($dossier . '/index.html', ''); // pas de liste des fichiers
    }
    $nom = $moi . '_' . $face . '_' . bin2hex(random_bytes(12)) . '.jpg';
    if (!move_uploaded_file($tmp, $dossier . '/' . $nom)) erreur("Impossible d'enregistrer la photo", 500);

    // Ancienne photo de cette face : supprimée
    $colonne = $face === 'recto' ? 'identite_recto' : 'identite_verso';
    $req = bdd()->prepare("SELECT $colonne FROM Utilisateur WHERE id = ?");
    $req->execute([$moi]);
    $ancien = $req->fetchColumn();
    if ($ancien && is_file($dossier . '/' . basename($ancien))) @unlink($dossier . '/' . basename($ancien));
    bdd()->prepare("UPDATE Utilisateur SET $colonne = ? WHERE id = ?")->execute([$nom, $moi]);

    // Les deux faces reçues : compte vérifié (l'équipe peut refuser ensuite depuis identites.php)
    bdd()->prepare(
        "UPDATE Utilisateur SET identite_statut = 'verifiee', identite_date = NOW()
         WHERE id = ? AND identite_recto IS NOT NULL AND identite_verso IS NOT NULL"
    )->execute([$moi]);
    repondre(['ok' => true, 'utilisateur' => utilisateur_public($moi)]);
}

erreur('Action inconnue', 400);
