<?php
// =============================================================
// photos.php — Ajouter une photo à une mission
// Méthode : POST (formulaire avec fichier, pas du JSON)
// Champs : photo (le fichier image), mission_id, jeton
// Réponse : { "ok": true, "url": "https://.../uploads/missions/...jpg" }
// Maximum 3 photos par mission. L'image est réduite (1200 px) pour
// économiser le quota de l'hébergement (50 Mo).
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Utilise la méthode POST', 405);
}

$utilisateur_id = utilisateur_connecte();
exiger_identite($utilisateur_id);
$mission_id = (int)($_POST['mission_id'] ?? 0);

// La mission doit exister et appartenir à l'utilisateur connecté
$req = bdd()->prepare('SELECT client_id FROM Mission WHERE id = ?');
$req->execute([$mission_id]);
$mission = $req->fetch();
if (!$mission) erreur('Mission introuvable', 404);
if ((int)$mission['client_id'] !== $utilisateur_id) erreur("Ce n'est pas ta mission", 403);

// 3 photos maximum (règle du design : photos 1/3, 2/3, 3/3)
$req = bdd()->prepare('SELECT COUNT(*) FROM Photo_Mission WHERE mission_id = ?');
$req->execute([$mission_id]);
$deja = (int)$req->fetchColumn();
if ($deja >= 3) erreur('3 photos maximum par mission');

// Vérification du fichier reçu
if (empty($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
    erreur('Photo manquante ou trop lourde');
}
$tmp = $_FILES['photo']['tmp_name'];
$infos = @getimagesize($tmp);
if (!$infos || !in_array($infos[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG], true)) {
    erreur('Format accepté : JPG ou PNG');
}

// Dossier de stockage (créé au premier envoi)
$dossier = __DIR__ . '/uploads/missions';
if (!is_dir($dossier) && !mkdir($dossier, 0755, true)) {
    erreur("Impossible de créer le dossier des photos sur le serveur", 500);
}
$nom = $mission_id . '_' . ($deja + 1) . '_' . bin2hex(random_bytes(4)) . '.jpg';
$chemin = $dossier . '/' . $nom;

// Réduction à 1200 px de large maximum (si l'extension GD est disponible)
$enregistre = false;
if (function_exists('imagecreatefromstring')) {
    $image = @imagecreatefromstring(file_get_contents($tmp));
    if ($image) {
        if (imagesx($image) > 1200) {
            $image = imagescale($image, 1200);
        }
        $enregistre = imagejpeg($image, $chemin, 80);
        imagedestroy($image);
    }
}
// Sinon on garde le fichier tel quel
if (!$enregistre) {
    $enregistre = move_uploaded_file($tmp, $chemin);
}
if (!$enregistre) erreur("Impossible d'enregistrer la photo", 500);

// Adresse publique de la photo
$url = 'https://' . $_SERVER['HTTP_HOST'] . rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/uploads/missions/' . $nom;

$req = bdd()->prepare('INSERT INTO Photo_Mission (mission_id, url, ordre) VALUES (?, ?, ?)');
$req->execute([$mission_id, $url, $deja + 1]);

repondre(['ok' => true, 'url' => $url], 201);
