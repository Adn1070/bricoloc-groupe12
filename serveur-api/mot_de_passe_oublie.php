<?php
// =============================================================
// mot_de_passe_oublie.php — Réinitialiser son mot de passe
// Méthode : POST (pas besoin d'être connecté)
//
// action "demander" { email }
//   → envoie un code à 6 chiffres par e-mail (valable 15 min)
//   → réponse toujours neutre : on ne dit pas si l'e-mail a un compte
// action "verifier" { email, code }
//   → vérifie le code (5 essais max) sans l'utiliser : l'app passe ensuite au nouveau mot de passe
// action "changer" { email, code, mot_de_passe }
//   → revérifie le code, enregistre le nouveau mot de passe
//   → réponse : { ok, jeton, utilisateur } (connecté directement)
//
// Le code n'est jamais stocké en clair : seulement son hash (comme un mot de passe).
// Colonnes ajoutées par mot_de_passe_oublie.sql : mdp_code, mdp_code_expire, mdp_code_essais
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Utilise la méthode POST', 405);
}

const DUREE_CODE = 15 * 60;   // validité du code : 15 minutes
const ESSAIS_MAX = 5;         // essais avant de devoir redemander un code
const ATTENTE_RENVOI = 60;    // 1 minute minimum entre deux envois

$d = lire_json();
$action = $d['action'] ?? '';
$email = strtolower(trim($d['email'] ?? ''));

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    erreur('Entre une adresse e-mail valide.');
}

$req = bdd()->prepare('SELECT id, nom, mdp_code, mdp_code_expire, mdp_code_essais FROM Utilisateur WHERE email = ?');
$req->execute([$email]);
$compte = $req->fetch();

// ---------- 1. Demander un code ----------
if ($action === 'demander') {
    $neutre = ['ok' => true, 'message' => 'Si un compte existe avec cet e-mail, un code vient de lui être envoyé.'];

    // E-mail inconnu : même réponse, rien n'est envoyé
    if (!$compte) repondre($neutre);

    // Anti-spam : pas plus d'un envoi par minute pour un même compte
    if ($compte['mdp_code_expire']) {
        $envoyeIlYA = time() - (strtotime($compte['mdp_code_expire']) - DUREE_CODE);
        if ($envoyeIlYA < ATTENTE_RENVOI) {
            erreur('Attends une minute avant de redemander un code.', 429);
        }
    }

    // Code à 6 chiffres tiré au hasard (générateur sûr)
    $code = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    bdd()->prepare('UPDATE Utilisateur SET mdp_code = ?, mdp_code_expire = ?, mdp_code_essais = 0 WHERE id = ?')
        ->execute([password_hash($code, PASSWORD_DEFAULT), date('Y-m-d H:i:s', time() + DUREE_CODE), $compte['id']]);

    // E-mail en texte simple
    $prenom = explode(' ', trim($compte['nom']))[0];
    $texte = "Bonjour $prenom,\n\n"
        . "Voici ton code pour choisir un nouveau mot de passe sur Brico Loc :\n\n"
        . "    $code\n\n"
        . "Il est valable 15 minutes.\n"
        . "Si tu n'as rien demandé, ignore cet e-mail : ton mot de passe ne change pas.\n\n"
        . "L'équipe Brico Loc";

    if (!envoyer_email($email, 'Ton code Brico Loc', $texte)) {
        // Envoi impossible : on annule le code et on le note dans le journal des bugs
        bdd()->prepare('UPDATE Utilisateur SET mdp_code = NULL, mdp_code_expire = NULL WHERE id = ?')->execute([$compte['id']]);
        try {
            bdd()->prepare("INSERT INTO Journal_Erreur (niveau, message, details, ecran) VALUES ('api', ?, ?, 'mot-de-passe-oublie')")
                ->execute(['Envoi e-mail impossible', 'mail() a renvoyé false']);
        } catch (Throwable $e) {}
        erreur("L'e-mail n'a pas pu être envoyé. Réessaie plus tard.", 500);
    }
    repondre($neutre);
}

// ---------- Vérification du code (étapes 2 et 3) ----------
// Arrête la requête avec un message clair si le code est faux, expiré ou s'il y a eu trop d'essais
function verifier_code($compte, $code) {
    $code = preg_replace('/\D/', '', (string)$code);
    if (!$compte || !$compte['mdp_code'] || strtotime($compte['mdp_code_expire']) < time()) {
        erreur('Code incorrect ou expiré. Redemande un code.');
    }
    if ((int)$compte['mdp_code_essais'] >= ESSAIS_MAX) {
        erreur('Trop d’essais. Redemande un nouveau code.', 429);
    }
    if (strlen($code) !== 6 || !password_verify($code, $compte['mdp_code'])) {
        bdd()->prepare('UPDATE Utilisateur SET mdp_code_essais = mdp_code_essais + 1 WHERE id = ?')->execute([$compte['id']]);
        $reste = ESSAIS_MAX - (int)$compte['mdp_code_essais'] - 1;
        erreur($reste > 0 ? "Code incorrect. Encore $reste essai" . ($reste > 1 ? 's' : '') . '.' : 'Trop d’essais. Redemande un nouveau code.');
    }
}

// ---------- 2. Vérifier le code (avant de choisir le nouveau mot de passe) ----------
if ($action === 'verifier') {
    verifier_code($compte, $d['code'] ?? '');
    repondre(['ok' => true]);
}

// ---------- 3. Code revérifié + nouveau mot de passe ----------
if ($action === 'changer') {
    verifier_code($compte, $d['code'] ?? '');
    $mdp = (string)($d['mot_de_passe'] ?? '');
    if (strlen($mdp) < 8) erreur('Le mot de passe doit faire au moins 8 caractères.');

    // Nouveau mot de passe (hash bcrypt) et code effacé (utilisable une seule fois)
    bdd()->prepare('UPDATE Utilisateur SET mot_de_passe = ?, mdp_code = NULL, mdp_code_expire = NULL, mdp_code_essais = 0 WHERE id = ?')
        ->execute([password_hash($mdp, PASSWORD_DEFAULT), $compte['id']]);

    repondre([
        'ok' => true,
        'jeton' => creer_jeton((int)$compte['id']),
        'utilisateur' => utilisateur_public((int)$compte['id']),
    ]);
}

erreur('Action inconnue');
