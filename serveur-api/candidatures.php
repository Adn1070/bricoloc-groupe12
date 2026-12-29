<?php
// =============================================================
// candidatures.php — Les candidatures des bricoleurs
//
// Tout passe en POST (le jeton voyage aussi dans le corps JSON),
// avec un champ « action » :
//   candidater { mission_id, message?, disponibilite, tarif_propose? }  → bricoleur
//   accepter   { candidature_id }                                       → client de la mission
//   refuser    { candidature_id }                                       → client de la mission
//   synchro    {}  → mes missions publiées (avec leurs candidatures)
//                    + les missions où j'ai candidaté (avec ma candidature)
// =============================================================
require 'commun.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Méthode non prise en charge', 405);
}

// Dates comparées à l'heure de Bruxelles (celle des téléphones)
date_default_timezone_set('Europe/Brussels');

$moi = utilisateur_connecte();
$d = lire_json();
$action = $d['action'] ?? '';
// Candidater, accepter, refuser : identité vérifiée obligatoire (la synchro reste libre)
if ($action !== 'synchro') exiger_identite($moi);

// Colonnes d'une mission renvoyées à l'app (mêmes noms que missions.php)
const CHAMPS_MISSION = 'm.id, m.titre, m.description, m.prix_propose, m.duree_estimee, m.materiel, m.quartier,
    m.latitude, m.longitude, m.statut, m.date_creation, m.client_id, m.bricoleur_id,
    u.nom AS client_nom, b.nom AS bricoleur_nom, u.telephone AS client_telephone, b.telephone AS bricoleur_telephone,
    (SELECT GROUP_CONCAT(url ORDER BY ordre SEPARATOR \'|\') FROM Photo_Mission p WHERE p.mission_id = m.id) AS photos,
    (SELECT COUNT(*) FROM Candidature c2 WHERE c2.mission_id = m.id) AS nb_candidatures,
    m.date_rendez_vous, m.date_fin_travail,
    u.note_moyenne AS client_note, (SELECT COUNT(*) FROM Avis ac WHERE ac.destinataire_id = u.id) AS client_nb_avis,
    pa.statut_paiement AS paiement_statut,
    pa.montant_total AS paiement_total, pa.commission AS paiement_commission,
    pa.montant_bricoleur AS paiement_net, pa.moyen_paiement AS paiement_moyen, pa.date_paiement,
    li.statut AS litige_statut, li.motif AS litige_motif, li.description AS litige_description, li.photo_url AS litige_photo,
    li.reponse AS litige_reponse, li.note_decision AS litige_decision,
    av_c.note AS avis_client_note, av_c.commentaire AS avis_client_commentaire, av_c.date_creation AS avis_client_date,
    av_b.note AS avis_bricoleur_note, av_b.commentaire AS avis_bricoleur_commentaire, av_b.date_creation AS avis_bricoleur_date';

// Jointures pour avoir le nom du client et du bricoleur accepté
// + le paiement et les avis (avis du client sur le bricoleur, avis du bricoleur sur le client)
const JOINTURES_MISSION = 'JOIN Utilisateur u ON u.id = m.client_id
    LEFT JOIN Utilisateur b ON b.id = m.bricoleur_id
    LEFT JOIN Paiement pa ON pa.mission_id = m.id
    LEFT JOIN Litige li ON li.mission_id = m.id
    LEFT JOIN Avis av_c ON av_c.mission_id = m.id AND av_c.auteur_id = m.client_id
    LEFT JOIN Avis av_b ON av_b.mission_id = m.id AND av_b.auteur_id = m.bricoleur_id';

// Retrouve une candidature avec la mission liée (pour accepter / refuser)
function candidature_et_mission($candidature_id) {
    $req = bdd()->prepare(
        'SELECT c.id, c.mission_id, c.bricoleur_id, c.statut, c.tarif_propose, m.client_id, m.titre, m.statut AS mission_statut
         FROM Candidature c JOIN Mission m ON m.id = c.mission_id
         WHERE c.id = ?'
    );
    $req->execute([(int)$candidature_id]);
    $c = $req->fetch();
    if (!$c) erreur('Candidature introuvable', 404);
    return $c;
}

// ---------- Candidater (bricoleur) ----------
if ($action === 'candidater') {
    $u = utilisateur_public($moi);
    if (!$u || $u['role'] === 'client') {
        erreur('Seuls les bricoleurs peuvent candidater', 403);
    }

    $mission_id = (int)($d['mission_id'] ?? 0);
    $req = bdd()->prepare('SELECT id, client_id, titre, statut FROM Mission WHERE id = ?');
    $req->execute([$mission_id]);
    $mission = $req->fetch();
    if (!$mission) erreur('Mission introuvable', 404);
    if ((int)$mission['client_id'] === $moi) erreur('Tu ne peux pas candidater à ta propre mission', 403);
    if (!in_array($mission['statut'], ['publiee', 'en_candidature'], true)) {
        erreur("Cette mission n'accepte plus de candidatures", 409);
    }

    $message = trim($d['message'] ?? '');
    $dispo = $d['disponibilite'] ?? '';
    $tarif = isset($d['tarif_propose']) && $d['tarif_propose'] !== null ? (float)$d['tarif_propose'] : null;
    // mb_strlen compte les lettres accentuées comme 1 caractère (strlen en secours)
    $longueur = function_exists('mb_strlen') ? mb_strlen($message) : strlen($message);
    if ($longueur > 500) erreur('Le message fait plus de 500 caractères');
    // Date et heure précises choisies dans le calendrier de l'app (« 2026-11-25 14:00:00 »)
    $date_dispo = $d['date_disponible'] ?? null;
    if ($date_dispo !== null) {
        $date = DateTime::createFromFormat('Y-m-d H:i:s', $date_dispo);
        if (!$date) erreur('Date de disponibilité invalide');
        if ($date < new DateTime('-1 hour')) erreur('Cette date est déjà passée');
        if ($date > new DateTime('+90 days')) erreur('Choisis une date dans les 2 prochains mois');
        // L'ancienne colonne (aujourdhui / demain / cette_semaine) est déduite de la date
        $ecart = (int)(new DateTime('today'))->diff((clone $date)->setTime(0, 0))->format('%r%a');
        $dispo = $ecart <= 0 ? 'aujourdhui' : ($ecart === 1 ? 'demain' : 'cette_semaine');
    }
    if (!in_array($dispo, ['aujourdhui', 'demain', 'cette_semaine'], true)) erreur('Choisis une disponibilité');
    if ($tarif !== null && $tarif <= 0) erreur('Le tarif doit être supérieur à 0');
    if ($tarif !== null && $tarif > 5000) erreur('Le tarif ne peut pas dépasser 5 000 €'); // même limite que le prix d'une mission

    try {
        $req = bdd()->prepare(
            'INSERT INTO Candidature (mission_id, bricoleur_id, message, disponibilite, date_disponible, tarif_propose)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $req->execute([$mission_id, $moi, $message ?: null, $dispo, $date_dispo, $tarif]);
    } catch (PDOException $e) {
        // Code 23000 = la contrainte UNIQUE (mission + bricoleur) refuse un doublon
        if ($e->getCode() === '23000') erreur('Tu as déjà candidaté à cette mission', 409);
        throw $e;
    }
    $id = (int)bdd()->lastInsertId();

    // La mission passe « en candidature » dès la première candidature
    bdd()->prepare("UPDATE Mission SET statut = 'en_candidature' WHERE id = ? AND statut = 'publiee'")
        ->execute([$mission_id]);

    // Notification push au client (même si son app est fermée)
    envoyer_push(
        (int)$mission['client_id'],
        'Nouvelle candidature',
        $u['nom'] . ' a candidaté à ta mission « ' . $mission['titre'] . ' »',
        ['cle' => "cand-$id-nouvelle", 'ecran' => 'detail', 'missionIdServeur' => $mission_id]
    );

    repondre(['ok' => true, 'id' => $id], 201);
}

// ---------- Accepter une candidature (client) ----------
if ($action === 'accepter') {
    $c = candidature_et_mission($d['candidature_id'] ?? 0);
    if ((int)$c['client_id'] !== $moi) erreur("Ce n'est pas ta mission", 403);
    if (!in_array($c['mission_statut'], ['publiee', 'en_candidature'], true)) {
        erreur('Un bricoleur a déjà été accepté pour cette mission', 409);
    }
    if ($c['statut'] !== 'en_attente') erreur('Cette candidature a déjà reçu une réponse', 409);

    // Les autres candidatures en attente (elles vont être refusées) : pour prévenir ces bricoleurs
    $req = bdd()->prepare("SELECT id, bricoleur_id FROM Candidature WHERE mission_id = ? AND id <> ? AND statut = 'en_attente'");
    $req->execute([$c['mission_id'], $c['id']]);
    $autres = $req->fetchAll();

    // Transaction : les 3 modifications réussissent ensemble ou pas du tout
    $pdo = bdd();
    $pdo->beginTransaction();
    try {
        $pdo->prepare("UPDATE Candidature SET statut = 'acceptee' WHERE id = ?")->execute([$c['id']]);
        $pdo->prepare("UPDATE Candidature SET statut = 'refusee' WHERE mission_id = ? AND id <> ? AND statut = 'en_attente'")
            ->execute([$c['mission_id'], $c['id']]);
        // Le tarif proposé par le bricoleur (s'il en a donné un) devient le prix convenu de la mission
        $pdo->prepare("UPDATE Mission SET statut = 'acceptee', bricoleur_id = ?, prix_propose = COALESCE(?, prix_propose) WHERE id = ?")
            ->execute([$c['bricoleur_id'], $c['tarif_propose'], $c['mission_id']]);
        $pdo->commit();
    } catch (PDOException $e) {
        $pdo->rollBack();
        erreur("Impossible d'accepter la candidature", 500);
    }

    // Notifications push : le bricoleur accepté, puis les autres
    envoyer_push(
        (int)$c['bricoleur_id'],
        'Bricoloc',
        'Le client a accepté ta candidature pour la mission « ' . $c['titre'] . ' » !',
        ['cle' => 'cand-' . $c['id'] . '-acceptee', 'ecran' => 'suivi', 'missionIdServeur' => (int)$c['mission_id']]
    );
    foreach ($autres as $autre) {
        envoyer_push(
            (int)$autre['bricoleur_id'],
            'Bricoloc',
            'Ta candidature pour « ' . $c['titre'] . " » n'a pas été retenue.",
            ['cle' => 'cand-' . $autre['id'] . '-refusee', 'ecran' => 'detail', 'missionIdServeur' => (int)$c['mission_id']]
        );
    }
    repondre(['ok' => true]);
}

// ---------- Refuser une candidature (client) ----------
if ($action === 'refuser') {
    $c = candidature_et_mission($d['candidature_id'] ?? 0);
    if ((int)$c['client_id'] !== $moi) erreur("Ce n'est pas ta mission", 403);
    if ($c['statut'] !== 'en_attente') erreur('Cette candidature a déjà reçu une réponse', 409);

    bdd()->prepare("UPDATE Candidature SET statut = 'refusee' WHERE id = ?")->execute([$c['id']]);
    envoyer_push(
        (int)$c['bricoleur_id'],
        'Bricoloc',
        'Ta candidature pour « ' . $c['titre'] . " » n'a pas été retenue.",
        ['cle' => 'cand-' . $c['id'] . '-refusee', 'ecran' => 'detail', 'missionIdServeur' => (int)$c['mission_id']]
    );
    repondre(['ok' => true]);
}

// ---------- Synchronisation (mes missions + mes candidatures) ----------
if ($action === 'synchro') {
    // Paiements réservés que le client n'a pas confirmés après 3 jours : versés au bricoleur
    liberer_paiements_echus($moi);

    // 1. Les missions que j'ai publiées, quel que soit leur statut
    $req = bdd()->prepare(
        'SELECT ' . CHAMPS_MISSION . ' FROM Mission m ' . JOINTURES_MISSION . '
         WHERE m.client_id = ? ORDER BY m.date_creation DESC'
    );
    $req->execute([$moi]);
    $mes_missions = $req->fetchAll();

    // Les candidatures reçues sur ces missions, avec le profil du bricoleur
    $req = bdd()->prepare(
        'SELECT c.id, c.mission_id, c.bricoleur_id, c.message, c.disponibilite, c.date_disponible, c.tarif_propose,
                c.statut, c.date_candidature, b.nom AS bricoleur_nom, b.quartier AS bricoleur_quartier,
                b.note_moyenne AS bricoleur_note,
                (SELECT COUNT(*) FROM Avis a WHERE a.destinataire_id = b.id) AS bricoleur_nb_avis
         FROM Candidature c
         JOIN Mission m ON m.id = c.mission_id
         JOIN Utilisateur b ON b.id = c.bricoleur_id
         WHERE m.client_id = ?
         ORDER BY c.date_candidature'
    );
    $req->execute([$moi]);
    $par_mission = [];
    foreach ($req->fetchAll() as $c) {
        $par_mission[$c['mission_id']][] = $c;
    }
    foreach ($mes_missions as &$m) {
        $m['candidatures'] = $par_mission[$m['id']] ?? [];
        // Mon numéro ne m'est pas utile ; celui du bricoleur seulement s'il est accepté (jointure b)
        $m['client_telephone'] = null;
    }
    unset($m);

    // 2. Les missions où j'ai candidaté, avec MA candidature seulement
    $req = bdd()->prepare(
        'SELECT ' . CHAMPS_MISSION . ',
                c.id AS cand_id, c.message AS cand_message, c.disponibilite AS cand_disponibilite,
                c.date_disponible AS cand_date_disponible,
                c.tarif_propose AS cand_tarif, c.statut AS cand_statut, c.date_candidature AS cand_date
         FROM Candidature c
         JOIN Mission m ON m.id = c.mission_id ' . JOINTURES_MISSION . '
         WHERE c.bricoleur_id = ?
         ORDER BY c.date_candidature DESC'
    );
    $req->execute([$moi]);
    $mes_candidatures = [];
    foreach ($req->fetchAll() as $ligne) {
        $mission = $ligne;
        // Numéro du client seulement si c'est MOI qu'il a accepté (vie privée)
        $mission['bricoleur_telephone'] = null;
        if ((int)$ligne['bricoleur_id'] !== $moi) {
            $mission['client_telephone'] = null;
            // Le paiement et le litige ne regardent que le client et le bricoleur accepté
            foreach (array_keys($mission) as $champ) {
                if (preg_match('/^(litige_|paiement_|date_paiement)/', $champ)) $mission[$champ] = null;
            }
            // Pas encore accepté : position arrondie (~500 m), comme dans missions.php
            if ($mission['latitude'] !== null) $mission['latitude'] = round($mission['latitude'] * 200) / 200;
            if ($mission['longitude'] !== null) $mission['longitude'] = round($mission['longitude'] * 200) / 200;
        }
        foreach (['cand_id', 'cand_message', 'cand_disponibilite', 'cand_date_disponible', 'cand_tarif', 'cand_statut', 'cand_date'] as $cle) {
            unset($mission[$cle]);
        }
        $mission['candidatures'] = [[
            'id' => $ligne['cand_id'],
            'mission_id' => $ligne['id'],
            'bricoleur_id' => $moi,
            'message' => $ligne['cand_message'],
            'disponibilite' => $ligne['cand_disponibilite'],
            'date_disponible' => $ligne['cand_date_disponible'],
            'tarif_propose' => $ligne['cand_tarif'],
            'statut' => $ligne['cand_statut'],
            'date_candidature' => $ligne['cand_date'],
        ]];
        $mes_candidatures[] = $mission;
    }

    repondre(['ok' => true, 'mes_missions' => $mes_missions, 'mes_candidatures' => $mes_candidatures]);
}

erreur('Action inconnue', 400);
