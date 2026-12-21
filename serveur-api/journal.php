<?php
// =============================================================
// journal.php — Enregistre un bug survenu dans l'app
// Méthode : POST, corps JSON :
// { "niveau": "erreur" | "plantage" | "api", "message", "details",
//   "ecran", "plateforme", "version_app", "utilisateur_id" }
// Pas besoin d'être connecté : un bug peut arriver avant la connexion.
// Les bugs se lisent ensuite dans rapport.php ou dans phpMyAdmin (table Journal_Erreur).
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Utilise la méthode POST', 405);
}

$d = lire_json();
// On coupe les textes trop longs pour ne pas remplir la base
$couper = fn($texte, $max) => mb_substr(trim((string)($texte ?? '')), 0, $max);

$niveau = in_array($d['niveau'] ?? '', ['erreur', 'plantage', 'api'], true) ? $d['niveau'] : 'erreur';
$message = $couper($d['message'] ?? '', 500);
if ($message === '') erreur('Message manquant');

// Protection simple : au maximum 300 bugs enregistrés par heure
$recents = (int)bdd()->query('SELECT COUNT(*) FROM Journal_Erreur WHERE date_creation > NOW() - INTERVAL 1 HOUR')->fetchColumn();
if ($recents >= 300) {
    repondre(['ok' => true, 'ignore' => true]);
}

$req = bdd()->prepare(
    'INSERT INTO Journal_Erreur (niveau, message, details, ecran, plateforme, version_app, utilisateur_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)'
);
$req->execute([
    $niveau,
    $message,
    $couper($d['details'] ?? '', 4000) ?: null,
    $couper($d['ecran'] ?? '', 100) ?: null,
    $couper($d['plateforme'] ?? '', 50) ?: null,
    $couper($d['version_app'] ?? '', 20) ?: null,
    !empty($d['utilisateur_id']) ? (int)$d['utilisateur_id'] : null,
]);

repondre(['ok' => true], 201);
