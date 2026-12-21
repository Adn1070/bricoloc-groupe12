<?php
// =============================================================
// push.php — Enregistre le jeton push du téléphone de l'utilisateur
//
// POST { "push_token": "ExponentPushToken[xxxx]" }  → à la connexion / ouverture de l'app
// POST { "push_token": null }                        → à la déconnexion (plus de notifications)
// Le jeton push est l'« adresse » du téléphone pour le service de notifications d'Expo.
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Méthode non prise en charge', 405);
}

$moi = utilisateur_connecte();
$d = lire_json();
$jeton_push = $d['push_token'] ?? null;

// Format attendu : ExponentPushToken[...] (ou null pour effacer)
if ($jeton_push !== null && !preg_match('/^Expo(nent)?PushToken\[[A-Za-z0-9_\-]+\]$/', $jeton_push)) {
    erreur('Jeton push invalide');
}

// Un téléphone = un seul compte : si un autre compte avait ce jeton, on le lui retire
if ($jeton_push !== null) {
    bdd()->prepare('UPDATE Utilisateur SET push_token = NULL WHERE push_token = ? AND id <> ?')
        ->execute([$jeton_push, $moi]);
}
bdd()->prepare('UPDATE Utilisateur SET push_token = ? WHERE id = ?')->execute([$jeton_push, $moi]);

repondre(['ok' => true]);
