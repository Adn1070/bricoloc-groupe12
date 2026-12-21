
## Vérification d'identité (carte d'identité)
- `identite.sql` : colonnes `identite_statut` (aucune / verifiee / refusee), `identite_recto`, `identite_verso`, `identite_date` dans `Utilisateur`. **À exécuter une fois dans phpMyAdmin.**
- `profil.php` action `identite` (formulaire : `face` = recto | verso, `photo`) : photo rangée dans `uploads/identites/`, dossier fermé au public par un `.htaccess`. Les deux faces reçues = compte vérifié. Action `moi` : profil à jour.
- `exiger_identite()` (commun.php) bloque avec une erreur 403 : publier (missions.php, photos.php), candidater / accepter / refuser (candidatures.php), suivi (suivi.php), écrire dans le chat (messages.php). Se connecter, s'inscrire et consulter restent libres.
- `identites.php?cle=CLE_RAPPORT` : page de l'équipe pour voir les cartes et valider / refuser (un refus efface les photos).
