
## Vérification d'identité (carte d'identité)
- `identite.sql` : colonnes `identite_statut` (aucune / verifiee / refusee), `identite_recto`, `identite_verso`, `identite_date` dans `Utilisateur`. **À exécuter une fois dans phpMyAdmin.**
- `profil.php` action `identite` (formulaire : `face` = recto | verso, `photo`) : photo rangée dans `uploads/identites/`, dossier fermé au public par un `.htaccess`. Les deux faces reçues = compte vérifié. Action `moi` : profil à jour.
- `exiger_identite()` (commun.php) bloque avec une erreur 403 : publier (missions.php, photos.php), candidater / accepter / refuser (candidatures.php), suivi (suivi.php), écrire dans le chat (messages.php). Se connecter, s'inscrire et consulter restent libres.
- `identites.php?cle=CLE_RAPPORT` : page de l'équipe pour voir les cartes et valider / refuser (un refus efface les photos).

## Litiges
- `litige.sql` : état `litige` du paiement et table `Litige`. **À exécuter une fois dans phpMyAdmin, avant d'envoyer les fichiers PHP.**
- `litige.php` (app) : `signaler` et `photo` (client), `repondre` (bricoleur). L'argent reste bloqué et n'est plus versé automatiquement.
- `litiges_equipe.php?cle=CLE_RAPPORT` : l'équipe lit les deux versions et tranche (payer le bricoleur ou rembourser le client).
- Si les deux s'arrangent, le client confirme le travail (`suivi.php`, action `liberer`) : le litige se ferme et le bricoleur est payé.

## Suppression du compte et support
- `support_compte.sql` : colonne `Utilisateur.date_suppression` et table `Demande_Support`. **À exécuter une fois dans phpMyAdmin, avant d'envoyer les fichiers PHP.**
- `compte.php` action `supprimer` (mot de passe redemandé) : refusé s'il y a une mission en cours. Les données personnelles et les photos sont effacées ; les missions terminées, paiements et avis restent au nom de « Compte supprimé ».
- `compte_supprime()` (commun.php) : un ancien jeton d'un compte supprimé est refusé (401).
- `support.php` (app) : `envoyer`, `liste`, `vu`. 5 demandes par jour maximum.
- `support_equipe.php?cle=CLE_RAPPORT` : l'équipe répond, la réponse s'affiche dans l'app.

## Date de naissance (âge minimum)
- `date_naissance.sql` : colonne `Utilisateur.date_naissance`. **À exécuter une fois dans phpMyAdmin, avant d'envoyer les fichiers PHP.**
- `exiger_age()` (commun.php) : 16 ans pour un client, 18 ans pour un bricoleur. Utilisée à l'inscription et quand on change de rôle (`profil.php`).
- La date est renvoyée seulement à son propriétaire. L'équipe la voit à côté de la carte d'identité (`identites.php`) pour comparer. Elle est effacée avec le compte (`compte.php`).
- Vide pour les comptes créés avant le 29/12.
