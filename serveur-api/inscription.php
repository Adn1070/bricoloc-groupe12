<?php
// =============================================================
// inscription.php — Créer un compte
// Méthode : POST
// Corps JSON : { "nom", "email", "mot_de_passe", "role", "date_naissance": "2001-05-14",
//               "quartier", "telephone", "cgu": true }
// Réponse   : { "ok": true, "jeton": "...", "utilisateur": {...} }
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Utilise la méthode POST', 405);
}

$d = lire_json();
$nom       = trim($d['nom'] ?? '');
$email     = strtolower(trim($d['email'] ?? ''));
$mdp       = $d['mot_de_passe'] ?? '';
$role      = $d['role'] ?? 'les_deux';
$naissance = trim((string)($d['date_naissance'] ?? ''));
$quartier  = trim($d['quartier'] ?? '') ?: null;
$telephone = trim($d['telephone'] ?? '') ?: null;

// Vérifications avant d'écrire en base
if ($nom === '')                                   erreur('Le nom est obligatoire');
if (!filter_var($email, FILTER_VALIDATE_EMAIL))    erreur('Adresse e-mail invalide');
if (strlen($mdp) < 8)                              erreur('Le mot de passe doit faire au moins 8 caractères');
if (!in_array($role, ['client', 'bricoleur', 'les_deux'], true)) erreur('Rôle invalide');
// Une ancienne version de l'app n'envoie pas la date : on dit quoi faire
if ($naissance === '')                             erreur('Indique ta date de naissance (mets l\'app à jour si tu ne vois pas ce champ)');
exiger_age($naissance, $role);
if (($d['cgu'] ?? false) !== true)                 erreur("Tu dois accepter les conditions générales d'utilisation");

// L'e-mail doit être unique
$req = bdd()->prepare('SELECT id FROM Utilisateur WHERE email = ?');
$req->execute([$email]);
if ($req->fetch()) {
    erreur('Un compte existe déjà avec cet e-mail', 409);
}

// Le mot de passe est haché (bcrypt) : on ne stocke jamais le mot de passe en clair
$req = bdd()->prepare(
    'INSERT INTO Utilisateur (nom, email, mot_de_passe, role, date_naissance, quartier, telephone)
     VALUES (?, ?, ?, ?, ?, ?, ?)'
);
$req->execute([$nom, $email, password_hash($mdp, PASSWORD_DEFAULT), $role, $naissance, $quartier, $telephone]);
$id = (int)bdd()->lastInsertId();

// Date d'acceptation des conditions générales (colonne ajoutée par favoris_cgu.sql)
try {
    bdd()->prepare('UPDATE Utilisateur SET date_cgu = NOW() WHERE id = ?')->execute([$id]);
} catch (PDOException $e) {
    // Colonne pas encore créée : l'inscription continue quand même
}

repondre([
    'ok' => true,
    'jeton' => creer_jeton($id),
    'utilisateur' => utilisateur_public($id),
], 201);
