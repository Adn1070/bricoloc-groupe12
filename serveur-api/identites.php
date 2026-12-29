<?php
// =============================================================
// identites.php — Contrôle des cartes d'identité envoyées (page web réservée à l'équipe)
// Adresse : https://mobile12.mob23.ephec.be/api/identites.php?cle=TA_CLE (même clé que rapport.php)
// Les photos sont dans uploads/identites/ (fermé au public) : seule cette page peut les afficher.
// =============================================================
require __DIR__ . '/config.php';

$cle = (string)($_GET['cle'] ?? $_POST['cle'] ?? '');
if (!hash_equals(CLE_RAPPORT, $cle)) {
    http_response_code(403);
    exit('Accès refusé');
}

$pdo = new PDO('mysql:host=' . BDD_HOTE . ';dbname=' . BDD_NOM . ';charset=utf8mb4', BDD_UTILISATEUR, BDD_MOT_DE_PASSE, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
$dossier = __DIR__ . '/uploads/identites';

// Affichage d'une photo : ?image=<id utilisateur>&face=recto|verso
if (isset($_GET['image'])) {
    $colonne = ($_GET['face'] ?? '') === 'verso' ? 'identite_verso' : 'identite_recto';
    $req = $pdo->prepare("SELECT $colonne FROM Utilisateur WHERE id = ?");
    $req->execute([(int)$_GET['image']]);
    $fichier = $dossier . '/' . basename((string)$req->fetchColumn());
    if (!is_file($fichier)) {
        http_response_code(404);
        exit;
    }
    header('Content-Type: image/jpeg');
    header('Cache-Control: no-store'); // pas de copie gardée par le navigateur
    readfile($fichier);
    exit;
}

// Valider / refuser (formulaire)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = (int)($_POST['utilisateur_id'] ?? 0);
    if (($_POST['decision'] ?? '') === 'verifiee') {
        $pdo->prepare("UPDATE Utilisateur SET identite_statut = 'verifiee', identite_date = NOW() WHERE id = ?")->execute([$id]);
    } else {
        // Refus : les photos sont effacées, la personne doit renvoyer les deux faces
        $req = $pdo->prepare('SELECT identite_recto, identite_verso FROM Utilisateur WHERE id = ?');
        $req->execute([$id]);
        foreach ($req->fetch() ?: [] as $fichier) {
            if ($fichier && is_file($dossier . '/' . basename($fichier))) @unlink($dossier . '/' . basename($fichier));
        }
        $pdo->prepare(
            "UPDATE Utilisateur SET identite_statut = 'refusee', identite_recto = NULL, identite_verso = NULL,
                    identite_date = NOW() WHERE id = ?"
        )->execute([$id]);
    }
    header('Location: identites.php?cle=' . urlencode($cle));
    exit;
}

$liste = $pdo->query(
    "SELECT id, nom, email, date_naissance, identite_statut, identite_date, identite_recto IS NOT NULL AS recto,
            identite_verso IS NOT NULL AS verso
     FROM Utilisateur WHERE identite_recto IS NOT NULL OR identite_verso IS NOT NULL OR identite_statut = 'refusee'
     ORDER BY identite_date DESC, id DESC"
)->fetchAll();

$e = fn($t) => htmlspecialchars((string)$t, ENT_QUOTES, 'UTF-8');
$libelles = ['aucune' => ['Incomplète', '#8A8A8A'], 'verifiee' => ['Vérifiée', '#5B8C5A'], 'refusee' => ['Refusée', '#D9534F']];
?>
<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Cartes d'identité — Bricoloc</title>
<style>
  body { font-family: Inter, Arial, sans-serif; background: #F4F1EC; color: #2B3A42; margin: 0; padding: 24px; }
  h1 { font-family: Poppins, Arial, sans-serif; font-size: 22px; }
  .carte { background: #fff; border-radius: 14px; padding: 16px; margin-bottom: 16px; border: 1px solid #E5DED4; }
  .photos { display: flex; gap: 12px; flex-wrap: wrap; margin: 12px 0; }
  .photos img { width: 300px; max-width: 100%; border-radius: 8px; border: 1px solid #E5DED4; }
  .statut { color: #fff; border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 600; }
  button { border: 0; border-radius: 10px; padding: 8px 14px; font-weight: 700; cursor: pointer; color: #fff; }
</style></head><body>
<h1>Cartes d'identité envoyées (<?= count($liste) ?>)</h1>
<p>Les deux faces reçues = compte vérifié automatiquement. Compare le nom et la date de naissance avec la carte. Refuse une carte fausse, illisible ou qui ne correspond pas : les photos sont effacées et le compte ne peut plus publier, candidater ni écrire tant qu'il n'a pas renvoyé les deux faces.</p>
<?php foreach ($liste as $u): [$texte, $couleur] = $libelles[$u['identite_statut']] ?? ['?', '#8A8A8A']; ?>
  <div class="carte">
    <strong><?= $e($u['nom']) ?></strong> (n° <?= (int)$u['id'] ?>) — <?= $e($u['email']) ?>
    <span class="statut" style="background: <?= $couleur ?>"><?= $texte ?></span>
    <?= $u['identite_date'] ? ' · ' . $e($u['identite_date']) : '' ?>
    <p>Date de naissance donnée à l'inscription : <strong><?= $u['date_naissance'] ? $e(date('d/m/Y', strtotime($u['date_naissance']))) : 'inconnue (compte plus ancien)' ?></strong></p>
    <div class="photos">
      <?php foreach (['recto', 'verso'] as $face): if ($u[$face]): ?>
        <img src="identites.php?cle=<?= urlencode($cle) ?>&image=<?= (int)$u['id'] ?>&face=<?= $face ?>" alt="<?= $face ?>">
      <?php endif; endforeach; ?>
    </div>
    <?php if ($u['identite_statut'] === 'refusee'): ?><p>Photos effacées : en attente d'un nouvel envoi.</p><?php endif; ?>
    <form method="post" style="display: inline">
      <input type="hidden" name="cle" value="<?= $e($cle) ?>">
      <input type="hidden" name="utilisateur_id" value="<?= (int)$u['id'] ?>">
      <button name="decision" value="verifiee" style="background: #5B8C5A">Valider</button>
      <button name="decision" value="refusee" style="background: #D9534F">Refuser</button>
    </form>
  </div>
<?php endforeach; ?>
</body></html>
