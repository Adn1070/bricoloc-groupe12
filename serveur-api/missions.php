<?php
// =============================================================
// missions.php — Les missions
//
// GET  missions.php                 → liste des missions ouvertes (accueil)
// GET  missions.php?quartier=Ixelles → liste filtrée par quartier
// GET  missions.php?id=3            → détail d'une mission (+ photos)
// POST missions.php                 → publier une mission (connexion requise)
// POST missions.php { action: "annuler", mission_id } → le client annule sa mission (encore ouverte)
//
// Vie privée : la liste et le détail publics renvoient une position ARRONDIE (~500 m),
// jamais le point exact de l'adresse (donné seulement au bricoleur accepté, via la synchro).
//      Corps JSON : { "titre", "description", "prix_propose", "duree_estimee",
//                     "materiel", "quartier", "adresse", "latitude", "longitude" }
// =============================================================
require 'commun.php';

$methode = $_SERVER['REQUEST_METHOD'];

// ---------- Détail d'une mission ----------
if ($methode === 'GET' && isset($_GET['id'])) {
    $req = bdd()->prepare(
        'SELECT m.id, m.titre, m.description, m.prix_propose, m.duree_estimee, m.materiel,
                m.quartier, ROUND(m.latitude * 200) / 200 AS latitude, ROUND(m.longitude * 200) / 200 AS longitude,
                m.statut, m.date_rendez_vous, m.date_creation,
                m.client_id, u.nom AS client_nom, u.photo_profil AS client_photo,
                u.note_moyenne AS client_note,
                (SELECT COUNT(*) FROM Candidature c WHERE c.mission_id = m.id) AS nb_candidatures
         FROM Mission m
         JOIN Utilisateur u ON u.id = m.client_id
         WHERE m.id = ?'
    );
    $req->execute([(int)$_GET['id']]);
    $mission = $req->fetch();
    if (!$mission) {
        erreur('Mission introuvable', 404);
    }
    // L'adresse exacte n'est pas envoyée ici : seulement le quartier et la zone
    $photos = bdd()->prepare('SELECT url, ordre FROM Photo_Mission WHERE mission_id = ? ORDER BY ordre');
    $photos->execute([$mission['id']]);
    $mission['photos'] = $photos->fetchAll();
    repondre(['ok' => true, 'mission' => $mission]);
}

// ---------- Liste des missions ouvertes ----------
if ($methode === 'GET') {
    $sql = 'SELECT m.id, m.titre, m.description, m.prix_propose, m.duree_estimee, m.materiel, m.quartier,
                   ROUND(m.latitude * 200) / 200 AS latitude, ROUND(m.longitude * 200) / 200 AS longitude,
                   m.statut, m.date_creation,
                   m.client_id, u.nom AS client_nom,
                   u.note_moyenne AS client_note,
                   (SELECT COUNT(*) FROM Avis a WHERE a.destinataire_id = u.id) AS client_nb_avis,
                   (SELECT url FROM Photo_Mission p WHERE p.mission_id = m.id ORDER BY ordre LIMIT 1) AS photo,
                   (SELECT GROUP_CONCAT(url ORDER BY ordre SEPARATOR \'|\') FROM Photo_Mission p2 WHERE p2.mission_id = m.id) AS photos,
                   (SELECT COUNT(*) FROM Candidature c WHERE c.mission_id = m.id) AS nb_candidatures
            FROM Mission m
            JOIN Utilisateur u ON u.id = m.client_id
            WHERE m.statut IN (\'publiee\', \'en_candidature\')';
    $params = [];
    if (!empty($_GET['quartier'])) {
        $sql .= ' AND m.quartier = ?';
        $params[] = $_GET['quartier'];
    }
    $sql .= ' ORDER BY m.date_creation DESC';
    $req = bdd()->prepare($sql);
    $req->execute($params);
    repondre(['ok' => true, 'missions' => $req->fetchAll()]);
}

// ---------- Annuler une mission (client, tant qu'aucun bricoleur n'est accepté) ----------
if ($methode === 'POST') {
    $d = lire_json();
    if (($d['action'] ?? '') === 'annuler') {
        $moi = utilisateur_connecte();
        $req = bdd()->prepare('SELECT id, client_id, titre, statut FROM Mission WHERE id = ?');
        $req->execute([(int)($d['mission_id'] ?? 0)]);
        $m = $req->fetch();
        if (!$m) erreur('Mission introuvable', 404);
        if ((int)$m['client_id'] !== $moi) erreur("Ce n'est pas ta mission", 403);
        if (!in_array($m['statut'], ['publiee', 'en_candidature'], true)) {
            erreur('Un bricoleur a déjà été accepté : la mission ne peut plus être annulée', 409);
        }
        // Les bricoleurs qui attendaient une réponse sont prévenus
        $req = bdd()->prepare("SELECT id, bricoleur_id FROM Candidature WHERE mission_id = ? AND statut = 'en_attente'");
        $req->execute([$m['id']]);
        $candidats = $req->fetchAll();

        $pdo = bdd();
        $pdo->beginTransaction();
        $pdo->prepare("UPDATE Candidature SET statut = 'refusee' WHERE mission_id = ? AND statut = 'en_attente'")->execute([$m['id']]);
        $pdo->prepare("UPDATE Mission SET statut = 'annulee' WHERE id = ?")->execute([$m['id']]);
        $pdo->commit();

        foreach ($candidats as $c) {
            envoyer_push((int)$c['bricoleur_id'], 'Mission annulée', 'Le client a annulé la mission « ' . $m['titre'] . ' »', [
                'cle' => 'cand-' . $c['id'] . '-refusee',
                'ecran' => 'detail',
                'missionIdServeur' => (int)$m['id'],
            ]);
        }
        repondre(['ok' => true]);
    }
}

// ---------- Publier une mission ----------
if ($methode === 'POST') {
    $client_id = utilisateur_connecte();
    exiger_identite($client_id);

    // Seuls les comptes « client » ou « les deux » peuvent publier
    $u = utilisateur_public($client_id);
    if (!$u || $u['role'] === 'bricoleur') {
        erreur('Seuls les clients peuvent publier une mission', 403);
    }

    $titre    = trim($d['titre'] ?? '');
    $prix     = (float)($d['prix_propose'] ?? 0);
    $duree    = $d['duree_estimee'] ?? null;
    $materiel = $d['materiel'] ?? 'fourni';

    if ($titre === '')  erreur('Le titre est obligatoire');
    if ((function_exists('mb_strlen') ? mb_strlen($titre) : strlen($titre)) > 100) erreur('Titre trop long (100 caractères maximum)');
    if ($prix <= 0)     erreur('Le prix doit être supérieur à 0');
    if ($prix > 5000)   erreur('Le prix ne peut pas dépasser 5 000 €');
    if ($duree !== null && !in_array($duree, ['moins_1h', 'environ_2h', 'demi_journee'], true)) erreur('Durée invalide');
    if (!in_array($materiel, ['fourni', 'a_apporter'], true)) erreur('Matériel invalide');

    $req = bdd()->prepare(
        'INSERT INTO Mission (client_id, titre, description, prix_propose, duree_estimee, materiel,
                              quartier, adresse, latitude, longitude)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $req->execute([
        $client_id,
        $titre,
        trim($d['description'] ?? '') ?: null,
        $prix,
        $duree,
        $materiel,
        trim($d['quartier'] ?? '') ?: null,
        trim($d['adresse'] ?? '') ?: null,
        isset($d['latitude']) ? (float)$d['latitude'] : null,
        isset($d['longitude']) ? (float)$d['longitude'] : null,
    ]);

    $mission_id = (int)bdd()->lastInsertId();

    // Prévient tous les bricoleurs (rôle bricoleur ou « les deux ») qui ont un téléphone enregistré
    $req = bdd()->prepare(
        "SELECT push_token FROM Utilisateur
         WHERE role IN ('bricoleur', 'les_deux') AND push_token IS NOT NULL AND id <> ?"
    );
    $req->execute([$client_id]);
    $jetons = $req->fetchAll(PDO::FETCH_COLUMN);
    if ($jetons) {
        $quartier = trim($d['quartier'] ?? '');
        envoyer_push_groupe(
            $jetons,
            'Nouvelle mission',
            $titre . ($quartier !== '' ? ' · ' . $quartier : '') . ' — ' . number_format($prix, floor($prix) == $prix ? 0 : 2, ',', ' ') . ' €',
            ['cle' => 'mission-' . $mission_id, 'ecran' => 'detail', 'missionIdServeur' => $mission_id, 'nouvelleMission' => true]
        );
    }

    repondre(['ok' => true, 'id' => $mission_id], 201);
}

erreur('Méthode non prise en charge', 405);
