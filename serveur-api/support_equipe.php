<?php
// =============================================================
// support_equipe.php — L'équipe répond aux demandes du support (page web réservée à l'équipe)
// Adresse : https://mobile12.mob23.ephec.be/api/support_equipe.php?cle=TA_CLE (même clé que rapport.php)
// La réponse s'affiche dans l'app : Profil → Aide et support → Contacter le support.
// =============================================================
require 'commun.php';
header('Content-Type: text/html; charset=utf-8'); // commun.php annonce du JSON : ici c'est une page
header('Referrer-Policy: no-referrer'); // la clé de l'adresse ne part pas vers un autre site

$cle = (string)($_GET['cle'] ?? $_POST['cle'] ?? '');
if (!hash_equals(CLE_RAPPORT, $cle)) {
    http_response_code(403);
    exit('Accès refusé');
}

// Réponse de l'équipe (formulaire). « reponse IS NULL » : on ne répond qu'une fois à une demande
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = (int)($_POST['demande_id'] ?? 0);
    $reponse = mb_substr(trim((string)($_POST['reponse'] ?? '')), 0, 1000);
    if ($reponse !== '') {
        $req = bdd()->prepare('UPDATE Demande_Support SET reponse = ?, date_reponse = NOW() WHERE id = ? AND reponse IS NULL');
        $req->execute([$reponse, $id]);
        if ($req->rowCount() === 1) {
            $req = bdd()->prepare('SELECT utilisateur_id FROM Demande_Support WHERE id = ?');
            $req->execute([$id]);
            envoyer_push((int)$req->fetchColumn(), 'Réponse du support', mb_substr($reponse, 0, 120), ['cle' => 'support-' . $id, 'ecran' => 'support']);
        }
    }
    header('Location: support_equipe.php?cle=' . urlencode($cle));
    exit;
}

$liste = bdd()->query(
    'SELECT s.*, u.nom, u.email, u.role FROM Demande_Support s JOIN Utilisateur u ON u.id = s.utilisateur_id
     ORDER BY s.reponse IS NULL DESC, s.id DESC LIMIT 200'
)->fetchAll();

$e = fn($t) => htmlspecialchars((string)$t, ENT_QUOTES, 'UTF-8');
$sujets = ['compte' => 'Mon compte', 'mission' => 'Une mission', 'paiement' => 'Un paiement', 'bug' => "Un bug dans l'app", 'autre' => 'Autre'];
$attente = count(array_filter($liste, fn($s) => $s['reponse'] === null));
?>
<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Support — Bricoloc</title>
<style>
  body { font-family: Inter, Arial, sans-serif; background: #F4F1EC; color: #2B3A42; margin: 0 auto; padding: 24px; max-width: 900px; line-height: 1.5; }
  h1 { font-family: Poppins, Arial, sans-serif; font-size: 22px; }
  h2 { font-size: 17px; margin: 0 0 4px; }
  .carte { background: #fff; border-radius: 14px; padding: 16px; margin-bottom: 16px; border: 1px solid #E5DED4; }
  .statut { color: #fff; border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 600; }
  .petit { color: #6B7780; font-size: 13px; }
  .reponse { background: #F4F1EC; border-radius: 10px; padding: 12px; }
  textarea { width: 100%; box-sizing: border-box; border: 1px solid #E5DED4; border-radius: 10px; padding: 10px; font: inherit; }
  button { border: 0; border-radius: 10px; padding: 10px 14px; margin-top: 8px; font-weight: 700; cursor: pointer; color: #fff; background: #E07A3E; }
</style></head><body>
<h1>Support (<?= $attente ?> en attente)</h1>
<p>Ta réponse s'affiche dans l'app de la personne. Ne demande jamais un mot de passe.</p>
<?php if (!$liste): ?><p>Aucune demande.</p><?php endif; ?>
<?php foreach ($liste as $s): $faite = $s['reponse'] !== null; ?>
  <div class="carte">
    <h2><?= $e($sujets[$s['sujet']] ?? $s['sujet']) ?> <span class="statut" style="background: <?= $faite ? '#5B8C5A' : '#D9534F' ?>"><?= $faite ? 'Répondu' : 'En attente' ?></span></h2>
    <div class="petit"><?= $e($s['nom']) ?> (<?= $e($s['email']) ?>, <?= $e($s['role']) ?>) · <?= $e($s['date_creation']) ?></div>
    <p><?= nl2br($e($s['message'])) ?></p>
    <?php if ($faite): ?>
      <div class="reponse"><strong>Réponse du <?= $e($s['date_reponse']) ?> :</strong><br><?= nl2br($e($s['reponse'])) ?></div>
    <?php else: ?>
      <form method="post">
        <input type="hidden" name="cle" value="<?= $e($cle) ?>">
        <input type="hidden" name="demande_id" value="<?= (int)$s['id'] ?>">
        <textarea name="reponse" rows="3" maxlength="1000" required placeholder="Ta réponse"></textarea>
        <button>Envoyer la réponse</button>
      </form>
    <?php endif; ?>
  </div>
<?php endforeach; ?>
</body></html>
