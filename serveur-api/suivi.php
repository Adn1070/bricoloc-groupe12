<?php
// =============================================================
// suivi.php — Les étapes d'une mission après l'acceptation d'un bricoleur
//
// POST JSON (jeton) avec « action » et « mission_id » :
//   rdv        { date: "2026-12-10 14:00:00" }   → client ou bricoleur : fixe (ou change) le rendez-vous convenu
//   reserver   { moyen: carte|paypal|apple_pay } → client : l'argent est bloqué (pas encore versé)
//   annuler    {}                               → client : avant le début du travail, l'argent lui est rendu
//   commencer  {}                               → bricoleur : « en cours » (seulement si l'argent est réservé)
//   terminer   {}                               → bricoleur : travail fini (« réalisée »)
//   liberer    {}                               → client : confirme le travail, le bricoleur est payé (- 15 %)
//   payer      { moyen }                        → anciennes missions commencées sans réservation
//   avis       { note: 1-5, commentaire }        → client ou bricoleur : avis sur l'autre
//
// Le serveur vérifie qui fait l'action et que l'étape précédente est faite (pas de saut d'étape).
// Sans réponse du client, le paiement est libéré 3 jours après la fin du travail
// (liberer_paiements_echus() dans commun.php, appelé par la synchro de candidatures.php).
// Problème signalé (litige.php) : l'argent reste bloqué, plus de versement automatique.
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

// Paiement déjà enregistré pour cette mission (false s'il n'y en a pas)
$req = bdd()->prepare('SELECT statut_paiement FROM Paiement WHERE mission_id = ?');
$req->execute([$m['id']]);
$statutPaiement = $req->fetchColumn();

// Moyen de paiement choisi dans l'app
function moyen_choisi($d) {
    $moyen = $d['moyen'] ?? 'carte';
    if (!in_array($moyen, ['carte', 'paypal', 'apple_pay'], true)) erreur('Moyen de paiement inconnu');
    return $moyen;
}

// Commission fixe de 15 % calculée par le serveur (jamais par l'app)
function montants($prix) {
    $total = round((float)$prix, 2);
    $commission = round($total * 0.15, 2);
    return ['total' => $total, 'commission' => $commission, 'net' => round($total - $commission, 2)];
}

// Change le statut de la mission et prévient l'autre personne par notification.
// « AND statut = ? » : si la mission a changé entre-temps (deux téléphones), rien n'est écrasé.
function avancer($m, $statut, $autre, $texte, $ecran = 'suivi') {
    $req = bdd()->prepare('UPDATE Mission SET statut = ? WHERE id = ? AND statut = ?');
    $req->execute([$statut, $m['id'], $m['statut']]);
    if ($req->rowCount() !== 1) erreur('La mission a changé entre-temps, actualise la page', 409);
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

// ---------- Réserver le paiement (client, une fois le rendez-vous fixé) ----------
if ($action === 'reserver') {
    if (!$estClient) erreur('Seul le client réserve le paiement', 403);
    if ($m['statut'] !== 'acceptee' || !$m['date_rendez_vous']) erreur('Le rendez-vous doit d\'abord être fixé', 409);
    $moyen = moyen_choisi($d);
    $p = montants($m['prix_propose']);
    try {
        bdd()->prepare(
            "INSERT INTO Paiement (mission_id, montant_total, taux_commission, commission, montant_bricoleur,
                                   moyen_paiement, statut_paiement, date_reservation)
             VALUES (?, ?, 15.00, ?, ?, ?, 'reserve', NOW())"
        )->execute([$m['id'], $p['total'], $p['commission'], $p['net'], $moyen]);
    } catch (PDOException $e) {
        // Code 23000 = un seul paiement par mission (contrainte UNIQUE)
        if ($e->getCode() === '23000') erreur('Le paiement est déjà réservé', 409);
        throw $e;
    }
    envoyer_push($autre, 'Paiement réservé', 'Tu peux faire la mission « ' . $m['titre'] . ' » : ton paiement est garanti', [
        'cle' => 'suivi-' . $m['id'] . '-reserve',
        'ecran' => 'suivi',
        'missionIdServeur' => (int)$m['id'],
    ]);
    repondre(['ok' => true, 'paiement' => $p]);
}

// ---------- Annuler (client, avant le début du travail) : l'argent réservé est rendu ----------
if ($action === 'annuler') {
    if (!$estClient) erreur('Seul le client peut annuler la mission', 403);
    if ($m['statut'] !== 'acceptee') erreur('La mission a déjà commencé : elle ne peut plus être annulée', 409);

    $pdo = bdd();
    $pdo->beginTransaction();
    $req = $pdo->prepare("UPDATE Mission SET statut = 'annulee' WHERE id = ? AND statut = 'acceptee'");
    $req->execute([$m['id']]);
    if ($req->rowCount() !== 1) {
        $pdo->rollBack();
        erreur('La mission a déjà commencé : elle ne peut plus être annulée', 409);
    }
    $req = $pdo->prepare("UPDATE Paiement SET statut_paiement = 'rembourse' WHERE mission_id = ? AND statut_paiement = 'reserve'");
    $req->execute([$m['id']]);
    $rembourse = $req->rowCount() === 1;
    $pdo->commit();

    envoyer_push($autre, 'Mission annulée', 'Le client a annulé la mission « ' . $m['titre'] . ' »', [
        'cle' => 'suivi-' . $m['id'] . '-annulee',
        'ecran' => 'detail',
        'missionIdServeur' => (int)$m['id'],
    ]);
    repondre(['ok' => true, 'rembourse' => $rembourse]);
}

// ---------- Commencer (bricoleur) ----------
if ($action === 'commencer') {
    if (!$estBricoleur) erreur('Seul le bricoleur démarre la mission', 403);
    if ($m['statut'] !== 'acceptee' || !$m['date_rendez_vous']) erreur('Le rendez-vous doit d\'abord être fixé', 409);
    if ($statutPaiement !== 'reserve') erreur('Le client doit d\'abord réserver le paiement', 409);
    avancer($m, 'en_cours', $autre, 'La mission « ' . $m['titre'] . ' » a commencé');
    repondre(['ok' => true]);
}

// ---------- Fin du travail (bricoleur) ----------
if ($action === 'terminer') {
    if (!$estBricoleur) erreur('Seul le bricoleur signale la fin du travail', 403);
    if ($m['statut'] !== 'en_cours') erreur('La mission n\'est pas en cours', 409);
    if ($statutPaiement === 'litige') erreur('Le client a signalé un problème : attends la décision', 409);
    avancer($m, 'realisee', $autre, 'Travail terminé pour « ' . $m['titre'] . ' » : vérifie-le et confirme', 'paiement');
    bdd()->prepare('UPDATE Mission SET date_fin_travail = NOW() WHERE id = ?')->execute([$m['id']]);
    repondre(['ok' => true]);
}

// ---------- Confirmer le travail (client) : l'argent réservé est versé au bricoleur ----------
if ($action === 'liberer' || ($action === 'payer' && in_array($statutPaiement, ['reserve', 'litige'], true))) {
    if (!$estClient) erreur('Seul le client confirme la mission', 403);
    if ($statutPaiement === 'litige') {
        // Problème réglé entre eux : le client confirme quand même, le litige se ferme
        if (!trancher_litige($m['id'], 'paye', 'Problème réglé : le client a confirmé le travail.')) erreur('Ce litige est déjà terminé', 409);
    } else {
        if ($m['statut'] !== 'realisee') erreur('Le bricoleur n\'a pas encore signalé la fin du travail', 409);
        if (!liberer_paiement($m['id'])) erreur('Ce paiement a déjà été versé', 409);
    }

    $req = bdd()->prepare('SELECT montant_total, commission, montant_bricoleur FROM Paiement WHERE mission_id = ?');
    $req->execute([$m['id']]);
    $p = $req->fetch();
    repondre(['ok' => true, 'paiement' => [
        'total' => (float)$p['montant_total'],
        'commission' => (float)$p['commission'],
        'net' => (float)$p['montant_bricoleur'],
    ]]);
}

// ---------- Paiement direct (client) : missions commencées avant l'ajout de la réservation ----------
if ($action === 'payer') {
    if (!$estClient) erreur('Seul le client paie la mission', 403);
    if ($m['statut'] !== 'realisee') erreur('Le bricoleur n\'a pas encore signalé la fin du travail', 409);
    $moyen = moyen_choisi($d);
    $p = montants($m['prix_propose']);

    $pdo = bdd();
    $pdo->beginTransaction();
    try {
        $pdo->prepare(
            "INSERT INTO Paiement (mission_id, montant_total, taux_commission, commission, montant_bricoleur,
                                   moyen_paiement, statut_paiement, date_paiement)
             VALUES (?, ?, 15.00, ?, ?, ?, 'paye', NOW())"
        )->execute([$m['id'], $p['total'], $p['commission'], $p['net'], $moyen]);
        $pdo->prepare("UPDATE Mission SET statut = 'terminee' WHERE id = ?")->execute([$m['id']]);
        $pdo->commit();
    } catch (PDOException $e) {
        $pdo->rollBack();
        if ($e->getCode() === '23000') erreur('Cette mission est déjà payée', 409);
        erreur('Paiement impossible', 500);
    }
    prevenir_paiement($m['id']);
    repondre(['ok' => true, 'paiement' => $p]);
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
