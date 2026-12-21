<?php
// =============================================================
// connexion.php — Se connecter
// Méthode : POST
// Corps JSON : { "email", "mot_de_passe" }
// Réponse   : { "ok": true, "jeton": "...", "utilisateur": {...} }
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Utilise la méthode POST', 405);
}

$d = lire_json();
$email = strtolower(trim($d['email'] ?? ''));
$mdp   = $d['mot_de_passe'] ?? '';

if ($email === '' || $mdp === '') {
    erreur('E-mail et mot de passe obligatoires');
}

$req = bdd()->prepare('SELECT id, mot_de_passe FROM Utilisateur WHERE email = ?');
$req->execute([$email]);
$ligne = $req->fetch();

// Même message que l'e-mail soit inconnu ou le mot de passe faux :
// on ne révèle pas quels e-mails ont un compte
if (!$ligne || !password_verify($mdp, $ligne['mot_de_passe'])) {
    erreur('E-mail ou mot de passe incorrect', 401);
}

repondre([
    'ok' => true,
    'jeton' => creer_jeton((int)$ligne['id']),
    'utilisateur' => utilisateur_public((int)$ligne['id']),
]);
