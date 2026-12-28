<?php
// =============================================================
// support.php — Contacter le support depuis l'app (Profil → Aide et support)
//
// POST JSON (jeton) avec « action » :
//   liste   {}                 → mes demandes et les réponses de l'équipe
//   envoyer { sujet, message } → nouvelle demande (5 par jour maximum)
//   vu      {}                 → mes réponses reçues sont lues
// L'équipe répond sur support_equipe.php. Pas besoin de carte d'identité : on peut
// avoir besoin d'aide justement parce qu'elle a été refusée.
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Méthode non prise en charge', 405);
}

const DEMANDES_PAR_JOUR = 5;

$moi = utilisateur_connecte();
$d = lire_json();
$action = $d['action'] ?? '';

// Mes demandes, la plus récente en premier
function mes_demandes($id) {
    $req = bdd()->prepare(
        'SELECT id, sujet, message, reponse, reponse_vue, date_creation, date_reponse
         FROM Demande_Support WHERE utilisateur_id = ? ORDER BY id DESC LIMIT 30'
    );
    $req->execute([$id]);
    return $req->fetchAll();
}

if ($action === 'liste') {
    repondre(['ok' => true, 'demandes' => mes_demandes($moi)]);
}

if ($action === 'vu') {
    bdd()->prepare('UPDATE Demande_Support SET reponse_vue = 1 WHERE utilisateur_id = ? AND reponse IS NOT NULL')->execute([$moi]);
    repondre(['ok' => true]);
}

if ($action === 'envoyer') {
    $sujet = $d['sujet'] ?? '';
    if (!in_array($sujet, ['compte', 'mission', 'paiement', 'bug', 'autre'], true)) erreur('Choisis un sujet');
    $message = trim((string)($d['message'] ?? ''));
    $longueur = function_exists('mb_strlen') ? mb_strlen($message) : strlen($message);
    if ($longueur < 10) erreur('Explique en quelques mots (10 caractères minimum)');
    if ($longueur > 1000) erreur('Message trop long (1000 caractères maximum)');

    // Limite : évite qu'un compte remplisse la base
    $req = bdd()->prepare('SELECT COUNT(*) FROM Demande_Support WHERE utilisateur_id = ? AND date_creation > NOW() - INTERVAL 1 DAY');
    $req->execute([$moi]);
    if ((int)$req->fetchColumn() >= DEMANDES_PAR_JOUR) {
        erreur('Tu as déjà envoyé ' . DEMANDES_PAR_JOUR . " demandes aujourd'hui. Réessaie demain.", 429);
    }

    bdd()->prepare('INSERT INTO Demande_Support (utilisateur_id, sujet, message) VALUES (?, ?, ?)')->execute([$moi, $sujet, $message]);
    repondre(['ok' => true, 'demandes' => mes_demandes($moi)], 201);
}

erreur('Action inconnue', 400);
