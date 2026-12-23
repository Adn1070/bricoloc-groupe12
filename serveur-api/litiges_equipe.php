<?php
// =============================================================
// litiges_equipe.php — L'équipe tranche les litiges (page web réservée à l'équipe)
// Adresse : https://mobile12.mob23.ephec.be/api/litiges_equipe.php?cle=TA_CLE (même clé que rapport.php)
// Deux décisions possibles : payer le bricoleur, ou rembourser le client.
// =============================================================
require 'commun.php';
header('Content-Type: text/html; charset=utf-8'); // commun.php annonce du JSON : ici c'est une page
header('Referrer-Policy: no-referrer'); // la clé de l'adresse ne part pas vers un autre site

$cle = (string)($_GET['cle'] ?? $_POST['cle'] ?? '');
if (!hash_equals(CLE_RAPPORT, $cle)) {
    http_response_code(403);
    exit('Accès refusé');
}

// Décision (formulaire)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $decision = $_POST['decision'] ?? '';
    if (in_array($decision, ['paye', 'rembourse'], true)) {
        trancher_litige((int)($_POST['mission_id'] ?? 0), $decision, mb_substr(trim((string)($_POST['note'] ?? '')), 0, 300));
    }
    header('Location: litiges_equipe.php?cle=' . urlencode($cle));
    exit;
}

$liste = bdd()->query(
    "SELECT l.*, m.titre, m.description AS mission_description, m.client_id, c.nom AS client_nom, b.nom AS bricoleur_nom,
            p.montant_total, p.montant_bricoleur
     FROM Litige l
     JOIN Mission m ON m.id = l.mission_id
     JOIN Utilisateur c ON c.id = m.client_id
     JOIN Utilisateur b ON b.id = m.bricoleur_id
     JOIN Paiement p ON p.mission_id = m.id
     ORDER BY l.statut = 'ouvert' DESC, l.date_creation DESC"
)->fetchAll();

// Les derniers messages du chat entre le client et le bricoleur : ils aident à comprendre
$messages = bdd()->prepare(
    'SELECT msg.type, msg.contenu, msg.image_url, msg.date_envoi, u.nom
     FROM Message msg JOIN Mission m ON m.id = msg.mission_id JOIN Utilisateur u ON u.id = msg.expediteur_id
     WHERE msg.mission_id = ? AND msg.expediteur_id IN (m.client_id, m.bricoleur_id)
       AND msg.destinataire_id IN (m.client_id, m.bricoleur_id)
     ORDER BY msg.date_envoi DESC, msg.id DESC LIMIT 20'
);

$e = fn($t) => htmlspecialchars((string)$t, ENT_QUOTES, 'UTF-8');
$euros = fn($n) => number_format((float)$n, 2, ',', ' ') . ' €';
$motifs = ['pas_fini' => 'Travail pas fini', 'mal_fait' => 'Travail mal fait', 'absent' => "Le bricoleur n'est pas venu", 'degats' => 'Dégâts chez le client', 'autre' => 'Autre problème'];
$libelles = ['ouvert' => ['À trancher', '#D9534F'], 'paye' => ['Bricoleur payé', '#5B8C5A'], 'rembourse' => ['Client remboursé', '#2B3A42']];
$ouverts = count(array_filter($liste, fn($l) => $l['statut'] === 'ouvert'));
?>
<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Litiges — Bricoloc</title>
<style>
  body { font-family: Inter, Arial, sans-serif; background: #F4F1EC; color: #2B3A42; margin: 0 auto; padding: 24px; max-width: 900px; line-height: 1.5; }
  h1 { font-family: Poppins, Arial, sans-serif; font-size: 22px; }
  h2 { font-size: 17px; margin: 0 0 4px; }
  .carte { background: #fff; border-radius: 14px; padding: 16px; margin-bottom: 16px; border: 1px solid #E5DED4; }
  .versions { display: flex; gap: 12px; flex-wrap: wrap; margin: 12px 0; }
  .version { flex: 1 1 260px; background: #F4F1EC; border-radius: 10px; padding: 12px; }
  .version img, .chat img { max-width: 100%; width: 260px; border-radius: 8px; display: block; margin-top: 8px; }
  .statut { color: #fff; border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 600; }
  .petit { color: #6B7780; font-size: 13px; }
  .chat { margin: 12px 0; } .chat p { margin: 4px 0; }
  textarea { width: 100%; box-sizing: border-box; border: 1px solid #E5DED4; border-radius: 10px; padding: 10px; font: inherit; }
  button { border: 0; border-radius: 10px; padding: 10px 14px; margin: 8px 8px 0 0; font-weight: 700; cursor: pointer; color: #fff; }
</style></head><body>
<h1>Litiges (<?= $ouverts ?> à trancher)</h1>
<p>Lis les deux versions et le chat, puis décide. La décision est définitive : les deux personnes sont prévenues et voient ton explication.</p>
<?php if (!$liste): ?><p>Aucun litige.</p><?php endif; ?>
<?php foreach ($liste as $l): [$texte, $couleur] = $libelles[$l['statut']]; $messages->execute([$l['mission_id']]); $chat = array_reverse($messages->fetchAll()); ?>
  <div class="carte">
    <h2><?= $e($l['titre']) ?> <span class="statut" style="background: <?= $couleur ?>"><?= $texte ?></span></h2>
    <div class="petit">Mission n° <?= (int)$l['mission_id'] ?> · signalé le <?= $e($l['date_creation']) ?> · <?= $euros($l['montant_total']) ?> bloqués (<?= $euros($l['montant_bricoleur']) ?> pour le bricoleur)</div>
    <p class="petit">Demande de départ : <?= nl2br($e($l['mission_description'])) ?></p>
    <div class="versions">
      <div class="version"><strong>Client : <?= $e($l['client_nom']) ?></strong><br><em><?= $e($motifs[$l['motif']] ?? $l['motif']) ?></em><br><?= nl2br($e($l['description'])) ?>
        <?php if ($l['photo_url']): ?><img src="<?= $e($l['photo_url']) ?>" alt="Photo du client"><?php endif; ?></div>
      <div class="version"><strong>Bricoleur : <?= $e($l['bricoleur_nom']) ?></strong><br><?= $l['reponse'] ? nl2br($e($l['reponse'])) : '<em>Pas encore de réponse</em>' ?></div>
    </div>
    <?php if ($chat): ?><details class="chat"><summary>Derniers messages du chat (<?= count($chat) ?>)</summary>
      <?php foreach ($chat as $msg): ?><p><strong><?= $e($msg['nom']) ?></strong> <span class="petit"><?= $e($msg['date_envoi']) ?></span><br><?= nl2br($e($msg['contenu'])) ?><?php if ($msg['image_url']): ?><img src="<?= $e($msg['image_url']) ?>" alt="Photo du chat"><?php endif; ?></p><?php endforeach; ?>
    </details><?php endif; ?>
    <?php if ($l['statut'] === 'ouvert'): ?>
      <form method="post" onsubmit="return confirm('Cette décision est définitive. Continuer ?')">
        <input type="hidden" name="cle" value="<?= $e($cle) ?>">
        <input type="hidden" name="mission_id" value="<?= (int)$l['mission_id'] ?>">
        <textarea name="note" rows="2" maxlength="300" required placeholder="Explication de la décision (visible par les deux personnes)"></textarea>
        <button name="decision" value="paye" style="background: #5B8C5A">Payer le bricoleur</button>
        <button name="decision" value="rembourse" style="background: #2B3A42">Rembourser le client</button>
      </form>
    <?php else: ?>
      <p><strong>Décision du <?= $e($l['date_decision']) ?> :</strong> <?= $e($l['note_decision']) ?></p>
    <?php endif; ?>
  </div>
<?php endforeach; ?>
</body></html>
