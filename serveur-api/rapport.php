<?php
// =============================================================
// rapport.php — Rapport des bugs de l'app (page web)
// Adresse : https://mobile12.mob23.ephec.be/api/rapport.php?cle=TA_CLE
// La clé (CLE_RAPPORT) est dans config.php : sans elle, la page est refusée.
// =============================================================
require __DIR__ . '/config.php';

if (!hash_equals(CLE_RAPPORT, (string)($_GET['cle'] ?? ''))) {
    http_response_code(403);
    exit('Accès refusé');
}

$pdo = new PDO('mysql:host=' . BDD_HOTE . ';dbname=' . BDD_NOM . ';charset=utf8mb4', BDD_UTILISATEUR, BDD_MOT_DE_PASSE, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);

// Bugs les plus fréquents (même message regroupé)
$frequents = $pdo->query(
    'SELECT message, niveau, COUNT(*) AS nb, MAX(date_creation) AS dernier
     FROM Journal_Erreur GROUP BY message, niveau ORDER BY nb DESC, dernier DESC LIMIT 20'
)->fetchAll();

// 100 derniers bugs en détail
$derniers = $pdo->query(
    'SELECT j.*, u.nom AS utilisateur_nom FROM Journal_Erreur j
     LEFT JOIN Utilisateur u ON u.id = j.utilisateur_id
     ORDER BY j.date_creation DESC LIMIT 100'
)->fetchAll();

$total = (int)$pdo->query('SELECT COUNT(*) FROM Journal_Erreur')->fetchColumn();
$jour = (int)$pdo->query('SELECT COUNT(*) FROM Journal_Erreur WHERE date_creation > NOW() - INTERVAL 1 DAY')->fetchColumn();

$e = fn($t) => htmlspecialchars((string)$t, ENT_QUOTES, 'UTF-8');
$couleurs = ['plantage' => '#D9534F', 'erreur' => '#E07A3E', 'api' => '#2B3A42'];
?>
<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rapport de bugs Bricoloc</title>
<style>
body{font-family:-apple-system,Segoe UI,sans-serif;background:#F4F1EC;color:#2B3A42;margin:0;padding:24px;max-width:1100px;margin:auto}
h1{color:#E07A3E;margin:0 0 4px}h2{margin-top:32px}
.stats{display:flex;gap:12px;margin:16px 0}.stat{background:#fff;border-radius:12px;padding:12px 18px}
.stat b{font-size:24px;display:block}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;font-size:14px}
th{background:#2B3A42;color:#fff;text-align:left;padding:8px}td{padding:8px;border-bottom:1px solid #eee;vertical-align:top}
.badge{color:#fff;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:600}
pre{white-space:pre-wrap;font-size:12px;background:#f7f7f7;padding:6px;border-radius:6px;margin:4px 0 0;max-height:160px;overflow:auto}
</style></head><body>
<h1>Rapport de bugs — Bricoloc</h1>
<div>Généré le <?= date('d/m/Y à H:i') ?></div>
<div class="stats">
  <div class="stat"><b><?= $jour ?></b>dernières 24 h</div>
  <div class="stat"><b><?= $total ?></b>au total</div>
</div>

<h2>Bugs les plus fréquents</h2>
<table><tr><th>Type</th><th>Message</th><th>Nombre</th><th>Dernière fois</th></tr>
<?php foreach ($frequents as $f): ?>
<tr><td><span class="badge" style="background:<?= $couleurs[$f['niveau']] ?? '#888' ?>"><?= $e($f['niveau']) ?></span></td>
<td><?= $e($f['message']) ?></td><td><?= (int)$f['nb'] ?></td><td><?= $e($f['dernier']) ?></td></tr>
<?php endforeach; if (!$frequents): ?><tr><td colspan="4">Aucun bug enregistré 🎉</td></tr><?php endif; ?>
</table>

<h2>100 derniers bugs</h2>
<table><tr><th>Date</th><th>Type</th><th>Message et détails</th><th>Écran</th><th>Appareil</th><th>Utilisateur</th></tr>
<?php foreach ($derniers as $b): ?>
<tr><td><?= $e($b['date_creation']) ?></td>
<td><span class="badge" style="background:<?= $couleurs[$b['niveau']] ?? '#888' ?>"><?= $e($b['niveau']) ?></span></td>
<td><?= $e($b['message']) ?><?php if ($b['details']): ?><pre><?= $e($b['details']) ?></pre><?php endif; ?></td>
<td><?= $e($b['ecran']) ?></td><td><?= $e($b['plateforme']) ?> <?= $e($b['version_app']) ?></td>
<td><?= $e($b['utilisateur_nom'] ?? '—') ?></td></tr>
<?php endforeach; ?>
</table>
</body></html>
