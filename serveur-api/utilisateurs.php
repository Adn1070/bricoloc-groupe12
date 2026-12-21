<?php
// =============================================================
// utilisateurs.php — Profil public d'un utilisateur et bricoleurs favoris
//
// POST JSON (jeton) avec « action » :
//   voir     { utilisateur_id } → profil public (jamais l'e-mail, le téléphone ni l'adresse),
//                                 statistiques, avis reçus et « favori » (est-il dans mes favoris ?)
//   favori   { utilisateur_id } → ajoute ou retire ce bricoleur de mes favoris → { favori }
//   favoris  {}                 → la liste de mes bricoleurs favoris
// Table : Favori_Bricoleur (voir favoris_bricoleurs.sql)
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Méthode non prise en charge', 405);
}

$moi = utilisateur_connecte();
$d = lire_json();
$action = $d['action'] ?? '';
$id = (int)($d['utilisateur_id'] ?? 0);

// Infos visibles par tout le monde (pas d'e-mail, de téléphone ni de position précise)
function profil_visible($id) {
    $req = bdd()->prepare(
        "SELECT u.id, u.nom, u.photo_profil, u.quartier, u.role, u.note_moyenne, u.date_creation,
                (SELECT COUNT(*) FROM Mission m WHERE m.bricoleur_id = u.id AND m.statut = 'terminee') AS missions_realisees,
                (SELECT COUNT(*) FROM Mission m WHERE m.client_id = u.id) AS missions_publiees,
                (SELECT COUNT(*) FROM Avis a WHERE a.destinataire_id = u.id) AS nb_avis
         FROM Utilisateur u WHERE u.id = ?"
    );
    $req->execute([$id]);
    return $req->fetch() ?: null;
}

// ---------- Voir un profil ----------
if ($action === 'voir') {
    $profil = profil_visible($id);
    if (!$profil) erreur('Utilisateur introuvable', 404);

    // Avis reçus, les plus récents d'abord
    $req = bdd()->prepare(
        'SELECT a.note, a.commentaire, a.date_creation, au.nom AS auteur_nom, m.titre AS mission_titre
         FROM Avis a
         JOIN Utilisateur au ON au.id = a.auteur_id
         JOIN Mission m ON m.id = a.mission_id
         WHERE a.destinataire_id = ?
         ORDER BY a.date_creation DESC
         LIMIT 50'
    );
    $req->execute([$id]);
    $avis = $req->fetchAll();

    $req = bdd()->prepare('SELECT 1 FROM Favori_Bricoleur WHERE utilisateur_id = ? AND bricoleur_id = ?');
    $req->execute([$moi, $id]);

    repondre(['ok' => true, 'profil' => $profil, 'avis' => $avis, 'favori' => (bool)$req->fetch()]);
}

// ---------- Ajouter / retirer un favori ----------
if ($action === 'favori') {
    if ($id === $moi) erreur('Tu ne peux pas te mettre en favori', 400);
    if (!profil_visible($id)) erreur('Utilisateur introuvable', 404);

    $req = bdd()->prepare('DELETE FROM Favori_Bricoleur WHERE utilisateur_id = ? AND bricoleur_id = ?');
    $req->execute([$moi, $id]);
    if ($req->rowCount() > 0) {
        repondre(['ok' => true, 'favori' => false]);
    }
    bdd()->prepare('INSERT INTO Favori_Bricoleur (utilisateur_id, bricoleur_id) VALUES (?, ?)')->execute([$moi, $id]);
    repondre(['ok' => true, 'favori' => true]);
}

// ---------- Mes favoris ----------
if ($action === 'favoris') {
    $req = bdd()->prepare(
        "SELECT u.id, u.nom, u.photo_profil, u.quartier, u.note_moyenne,
                (SELECT COUNT(*) FROM Avis a WHERE a.destinataire_id = u.id) AS nb_avis
         FROM Favori_Bricoleur f
         JOIN Utilisateur u ON u.id = f.bricoleur_id
         WHERE f.utilisateur_id = ?
         ORDER BY f.date_ajout DESC"
    );
    $req->execute([$moi]);
    repondre(['ok' => true, 'favoris' => $req->fetchAll()]);
}

erreur('Action inconnue', 400);
