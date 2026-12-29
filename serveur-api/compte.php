<?php
// =============================================================
// compte.php — Supprimer son compte
//
// POST JSON (jeton) : { action: 'supprimer', mot_de_passe }
//
// Refusé tant qu'une mission est en cours (l'autre personne et l'argent réservé en dépendent).
// Effacé : nom, e-mail, mot de passe, téléphone, date de naissance, photos, carte d'identité, zone, messages,
//          favoris, candidatures, demandes au support, notifications.
// Gardé sans nom (« Compte supprimé ») : missions terminées, paiements et avis,
//          pour que l'historique de l'autre personne reste juste.
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Méthode non prise en charge', 405);
}

$moi = utilisateur_connecte();
$d = lire_json();
if (($d['action'] ?? '') !== 'supprimer') erreur('Action inconnue', 400);

$pdo = bdd();

// 1. Mot de passe redemandé : un téléphone prêté ou volé ne suffit pas pour supprimer le compte
$req = $pdo->prepare('SELECT mot_de_passe, photo_profil, identite_recto, identite_verso FROM Utilisateur WHERE id = ?');
$req->execute([$moi]);
$compte = $req->fetch();
if (!$compte || !password_verify((string)($d['mot_de_passe'] ?? ''), $compte['mot_de_passe'])) {
    erreur('Mot de passe incorrect', 403);
}

// Renvoie une seule colonne sous forme de liste
function colonne($sql, $params) {
    $req = bdd()->prepare($sql);
    $req->execute($params);
    return $req->fetchAll(PDO::FETCH_COLUMN);
}

$prevenir = [];
$photos = [];
try {
    $pdo->beginTransaction();

    // 2. Pas de mission en cours, ni côté client ni côté bricoleur.
    //    FOR UPDATE : personne ne peut accepter une candidature pendant la suppression.
    colonne("SELECT id FROM Mission WHERE client_id = ? AND statut IN ('publiee', 'en_candidature') FOR UPDATE", [$moi]);
    colonne(
        "SELECT m.id FROM Mission m JOIN Candidature c ON c.mission_id = m.id
         WHERE c.bricoleur_id = ? AND c.statut = 'en_attente' FOR UPDATE",
        [$moi]
    );
    $en_cours = colonne(
        "SELECT id FROM Mission WHERE (client_id = ? OR bricoleur_id = ?) AND statut IN ('acceptee', 'en_cours', 'realisee') FOR UPDATE",
        [$moi, $moi]
    );
    if ($en_cours) {
        $pdo->rollBack();
        $n = count($en_cours);
        erreur("Tu as $n mission" . ($n > 1 ? 's' : '') . " en cours. Ton compte pourra être supprimé quand elle" . ($n > 1 ? 's seront terminées ou annulées.' : ' sera terminée ou annulée.'), 409);
    }

    // 3. Photos à effacer du serveur (après la validation en base)
    $photos = array_merge(
        colonne('SELECT p.url FROM Photo_Mission p JOIN Mission m ON m.id = p.mission_id WHERE m.client_id = ?', [$moi]),
        colonne('SELECT image_url FROM Message WHERE expediteur_id = ? AND image_url IS NOT NULL', [$moi]),
        colonne('SELECT l.photo_url FROM Litige l JOIN Mission m ON m.id = l.mission_id WHERE m.client_id = ? AND l.photo_url IS NOT NULL', [$moi]),
        array_filter([$compte['photo_profil']])
    );

    // 4. Mes missions encore ouvertes : annulées, les candidats sont prévenus
    $req = $pdo->prepare(
        "SELECT c.id, c.bricoleur_id, c.mission_id, m.titre FROM Candidature c JOIN Mission m ON m.id = c.mission_id
         WHERE m.client_id = ? AND c.statut = 'en_attente'"
    );
    $req->execute([$moi]);
    $prevenir = $req->fetchAll();
    $etapes = [
        "UPDATE Candidature c JOIN Mission m ON m.id = c.mission_id SET c.statut = 'refusee' WHERE m.client_id = ? AND c.statut = 'en_attente'",
        "UPDATE Mission SET statut = 'annulee' WHERE client_id = ? AND statut IN ('publiee', 'en_candidature')",
        // 5. Détails personnels de mes missions (le titre reste, pour l'historique de l'autre personne)
        'DELETE p FROM Photo_Mission p JOIN Mission m ON m.id = p.mission_id WHERE m.client_id = ?',
        'UPDATE Mission SET description = NULL, adresse = NULL, latitude = NULL, longitude = NULL WHERE client_id = ?',
        'UPDATE Litige l JOIN Mission m ON m.id = l.mission_id SET l.photo_url = NULL WHERE m.client_id = ?',
        // 6. Mes candidatures : supprimées, sauf celles des missions faites (texte effacé)
        "UPDATE Mission m JOIN Candidature c ON c.mission_id = m.id SET m.statut = 'publiee'
         WHERE c.bricoleur_id = ? AND c.statut = 'en_attente' AND m.statut = 'en_candidature'
           AND (SELECT COUNT(*) FROM Candidature c2 WHERE c2.mission_id = m.id) = 1",
        "DELETE FROM Candidature WHERE bricoleur_id = ? AND statut <> 'acceptee'",
        'UPDATE Candidature SET message = NULL WHERE bricoleur_id = ?',
        // 7. Le reste de mes données
        'DELETE FROM Message WHERE expediteur_id = ?',
        'DELETE FROM Favori WHERE utilisateur_id = ?',
        'DELETE FROM Favori_Bricoleur WHERE utilisateur_id = ?',
        'DELETE FROM Favori_Bricoleur WHERE bricoleur_id = ?',
        'DELETE FROM Notification WHERE utilisateur_id = ?',
        'DELETE FROM Demande_Support WHERE utilisateur_id = ?',
        'UPDATE Journal_Erreur SET utilisateur_id = NULL WHERE utilisateur_id = ?',
    ];
    foreach ($etapes as $sql) $pdo->prepare($sql)->execute([$moi]);

    // 8. Le compte lui-même : plus aucune donnée personnelle, connexion impossible.
    //    L'ancienne adresse e-mail redevient libre pour une nouvelle inscription.
    $pdo->prepare(
        "UPDATE Utilisateur SET nom = 'Compte supprimé', email = CONCAT('supprime-', id, '@bricoloc.invalid'),
                mot_de_passe = ?, telephone = NULL, date_naissance = NULL, photo_profil = NULL, quartier = NULL, latitude = NULL, longitude = NULL,
                push_token = NULL, identite_statut = 'aucune', identite_recto = NULL, identite_verso = NULL, identite_date = NULL,
                mdp_code = NULL, mdp_code_expire = NULL, date_suppression = NOW()
         WHERE id = ?"
    )->execute([password_hash(bin2hex(random_bytes(32)), PASSWORD_DEFAULT), $moi]);

    $pdo->commit();
} catch (PDOException $e) {
    // Une seule erreur annule tout : jamais de compte à moitié supprimé
    if ($pdo->inTransaction()) $pdo->rollBack();
    erreur("Impossible de supprimer le compte pour l'instant. Réessaie ou contacte le support.", 500);
}

// 9. Fichiers effacés du serveur. basename() et la liste des dossiers empêchent de sortir de uploads/
foreach ($photos as $url) {
    if (preg_match('#/uploads/(missions|messages|litiges|profils)/([^/]+)$#', (string)$url, $m)) {
        @unlink(__DIR__ . '/uploads/' . $m[1] . '/' . basename($m[2]));
    }
}
foreach (['identite_recto', 'identite_verso'] as $face) {
    if ($compte[$face]) @unlink(__DIR__ . '/uploads/identites/' . basename($compte[$face]));
}

foreach ($prevenir as $c) {
    envoyer_push((int)$c['bricoleur_id'], 'Mission annulée', 'Le client a annulé la mission « ' . $c['titre'] . ' »', [
        'cle' => 'cand-' . $c['id'] . '-refusee',
        'ecran' => 'detail',
        'missionIdServeur' => (int)$c['mission_id'],
    ]);
}
repondre(['ok' => true]);
