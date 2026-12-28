-- =============================================================
-- vider_donnees.sql — Vide TOUTES les données de test (comptes, missions, messages…)
-- Les tables et leur structure sont gardées. IRRÉVERSIBLE.
-- À exécuter dans phpMyAdmin : cliquer d'abord sur la base mobile12, puis onglet SQL.
--
-- DELETE (et pas TRUNCATE) : les compteurs d'id continuent (pas de retour à 1).
-- Ainsi, un ancien jeton de connexion encore gardé dans un téléphone ne peut pas
-- tomber sur un NOUVEAU compte qui aurait réutilisé le même id.
-- =============================================================
USE mobile12;
SET FOREIGN_KEY_CHECKS = 0;

DELETE FROM Message;
DELETE FROM Avis;
DELETE FROM Paiement;
DELETE FROM Candidature;
DELETE FROM Photo_Mission;
DELETE FROM Favori;
DELETE FROM Favori_Bricoleur;
DELETE FROM Notification;
DELETE FROM Demande_Support;
DELETE FROM Litige;
DELETE FROM Mission;
DELETE FROM Utilisateur;
DELETE FROM Journal_Erreur;

SET FOREIGN_KEY_CHECKS = 1;
