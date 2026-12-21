<?php
// =============================================================
// suivi.php — Les étapes d'une mission après l'acceptation d'un bricoleur
//
// POST JSON (jeton) avec « action » et « mission_id » :
//   rdv        { date: "2026-12-10 14:00:00" }   → client ou bricoleur : fixe (ou change) le rendez-vous convenu
//   commencer  {}                               → bricoleur : la mission passe « en cours »
//   terminer   {}                               → bricoleur : travail fini (« réalisée »)
//   payer      { moyen: carte|paypal|apple_pay } → client : paiement enregistré (15 %), mission terminée
//   avis       { note: 1-5, commentaire }        → client ou bricoleur : avis sur l'autre
//
// Le serveur vérifie qui fait l'action et que l'étape précédente est faite (pas de saut d'étape).
// Paiement : enregistré en base sans vraie transaction bancaire (Stripe en mode test prévu plus tard).
// =============================================================
require 'commun.php';
date_default_timezone_set('Europe/Brussels');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    erreur('Méthode non prise en charge', 405);
}

$moi = utilisateur_connecte();
$d = lire_json();
$action = $d['action'] ?? '';
exiger_identite($moi);

$req = bdd()->prepare('SELECT id, titre, client_id, bricoleur_id, prix_propose, statut, date_rendez_vous FROM Mission WHERE id = ?');
$req->execute([(int)($d['mission_id'] ?? 0)]);
$m = $req->fetch();
if (!$m) erreur('Mission introuvable', 404);
if (!$m['bricoleur_id']) erreur("Aucun bricoleur n'a encore été accepté", 409);

$estClient = (int)$m['client_id'] === $moi;
$estBricoleur = (int)$m['bricoleur_id'] === $moi;
if (!$estClient && !$estBricoleur) erreur("Ce n'est pas ta mission", 403);
$autre = $estClient ? (int)$m['bricoleur_id'] : (int)$m['client_id'];

// Change le statut de la mission et prévient l'autre personne par notification
function avancer($m, $statut, $autre, $texte, $ecran = 'suivi') {
    bdd()->prepare('UPDATE Mission SET statut = ? WHERE id = ?')->execute([$statut, $m['id']]);
    envoyer_push($autre, 'Bricoloc', $texte, [
        'cle' => 'suivi-' . $m['id'] . '-' . $statut,
        'ecran' => $ecran,
        'missionIdServeur' => (int)$m['id'],
    ]);
}

// ---------- Rendez-vous (client ou bricoleur, après s'être mis d'accord dans le chat) ----------
if ($action === 'rdv') {
    if ($m['statut'] !== 'acceptee') erreur('Le rendez-vous se fixe juste après l\'acceptation', 409);
    $date = DateTime::createFromFormat('Y-m-d H:i:s', $d['date'] ?? '');
    if (!$date) erreur('Date de rendez-vous invalide');
    if ($date < new DateTime('-1 hour')) erreur('Cette date est déjà passée');

    bdd()->prepare('UPDATE Mission SET date_rendez_vous = ? WHERE id = ?')->execute([$date->format('Y-m-d H:i:s'), $m['id']]);
    envoyer_push($autre, 'Rendez-vous fixé', '« ' . $m['titre'] . ' » : le ' . $date->format('d/m à H\hi'), [
        'cle' => 'suivi-' . $m['id'] . '-rdv-' . $date->format('YmdHi'),
        'ecran' => 'suivi',
        'missionIdServeur' => (int)$m['id'],
    ]);
    repondre(['ok' => true]);
}

// ---------- Commencer (bricoleur) ----------
if ($action === 'commencer') {
    if (!$estBricoleur) erreur('Seul le bricoleur démarre la mission', 403);
    if ($m['statut'] !== 'acceptee' || !$m['date_rendez_vous']) erreur('Le rendez-vous doit d\'abord être fixé', 409);
    avancer($m, 'en_cours', $autre, 'La mission « ' . $m['titre'] . ' » a commencé');
    repondre(['ok' => true]);
}

// ---------- Fin du travail (bricoleur) ----------
if ($action === 'terminer') {
    if (!$estBricoleur) erreur('Seul le bricoleur signale la fin du travail', 403);
    if ($m['statut'] !== 'en_cours') erreur('La mission n\'est pas en cours', 409);
    avancer($m, 'realisee', $autre, 'Travail terminé pour « ' . $m['titre'] . ' » : il reste à valider et payer', 'paiement');
    repondre(['ok' => true]);
}

// ---------- Paiement (client) ----------
if ($action === 'payer') {
    if (!$estClient) erreur('Seul le client paie la mission', 403);
    if ($m['statut'] !== 'realisee') erreur('Le bricoleur n\'a pas encore signalé la fin du travail', 409);
    $moyen = $d['moyen'] ?? 'carte';
    if (!in_array($moyen, ['carte', 'paypal', 'apple_pay'], true)) erreur('Moyen de paiement inconnu');

    // Commission fixe de 15 % calculée par le serveur (jamais par l'app)
    $total = round((float)$m['prix_propose'], 2);
    $commission = round($total * 0.15, 2);
    $net = round($total - $commission, 2);

    $pdo = bdd();
    $pdo->beginTransaction();
    try {
        $pdo->prepare(
            "INSERT INTO Paiement (mission_id, montant_total, taux_commission, commission, montant_bricoleur,
                                   moyen_paiement, statut_paiement, date_paiement)
             VALUES (?, ?, 15.00, ?, ?, ?, 'paye', NOW())"
        )->execute([$m['id'], $total, $commission, $net, $moyen]);
        $pdo->prepare("UPDATE Mission SET statut = 'terminee' WHERE id = ?")->execute([$m['id']]);
        $pdo->commit();
    } catch (PDOException $e) {
        $pdo->rollBack();
        if ($e->getCode() === '23000') erreur('Cette mission est déjà payée', 409);
        erreur('Paiement impossible', 500);
    }
    envoyer_push($autre, 'Paiement reçu', number_format($net, 2, ',', ' ') . ' € pour « ' . $m['titre'] . ' »', [
        'cle' => 'suivi-' . $m['id'] . '-paye',
        'ecran' => 'paiement-recu',
        'missionIdServeur' => (int)$m['id'],
    ]);
    repondre(['ok' => true, 'paiement' => ['total' => $total, 'commission' => $commission, 'net' => $net]]);
}

// ---------- Avis (client ou bricoleur) ----------
if ($action === 'avis') {
    if ($m['statut'] !== 'terminee') erreur('L\'avis se laisse une fois la mission terminée', 409);
    $note = (int)($d['note'] ?? 0);
    if ($note < 1 || $note > 5) erreur('La note doit être entre 1 et 5');
    $commentaire = trim($d['commentaire'] ?? '');
    $longueur = function_exists('mb_strlen') ? mb_strlen($commentaire) : strlen($commentaire);
    if ($longueur > 300) erreur('Commentaire trop long (300 caractères maximum)');

    try {
        bdd()->prepare(
            'INSERT INTO Avis (mission_id, auteur_id, destinataire_id, note, commentaire) VALUES (?, ?, ?, ?, ?)'
        )->execute([$m['id'], $moi, $autre, $note, $commentaire ?: null]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') erreur('Tu as déjà laissé un avis pour cette mission', 409);
        throw $e;
    }
    envoyer_push($autre, 'Nouvel avis', 'Tu as reçu ' . $note . ' étoile' . ($note > 1 ? 's' : '') . ' pour « ' . $m['titre'] . ' »', [
        'cle' => 'suivi-' . $m['id'] . '-avis-' . $moi,
        'ecran' => $estClient ? 'avis-client' : 'suivi',
        'missionIdServeur' => (int)$m['id'],
    ]);
    repondre(['ok' => true], 201);
}

erreur('Action inconnue', 400);
