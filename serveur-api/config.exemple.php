<?php
// Modèle de config.php : le vrai fichier (avec les mots de passe) n'est PAS sur GitHub.
// Copier ce fichier en config.php, remplir les valeurs (page Moodle « Accès hébergement mobile12 »),
// puis l'envoyer dans /api du serveur par FileZilla. Ne jamais le mettre sur Git.

define('BDD_HOTE', 'localhost');
define('BDD_NOM', 'mobile12');
define('BDD_UTILISATEUR', 'mobile12');
define('BDD_MOT_DE_PASSE', 'A_REMPLIR');

define('CLE_SECRETE', 'A_REMPLIR_longue_chaine_aleatoire'); // signature des jetons de connexion
define('DUREE_JETON', 60 * 60 * 24 * 30);                     // 30 jours
define('CLE_RAPPORT', 'A_REMPLIR');                            // accès à rapport.php et identites.php
