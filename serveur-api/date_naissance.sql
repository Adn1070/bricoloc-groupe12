-- =============================================================
-- date_naissance.sql — À exécuter UNE fois dans phpMyAdmin (base mobile12, onglet SQL)
-- AVANT d'envoyer les nouveaux fichiers PHP.
-- Date de naissance demandée à l'inscription : le serveur calcule l'âge.
-- NULL = compte créé avant cette règle.
-- =============================================================
USE mobile12;

ALTER TABLE Utilisateur ADD COLUMN date_naissance DATE DEFAULT NULL AFTER telephone;
