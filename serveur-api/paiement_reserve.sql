-- =============================================================
-- paiement_reserve.sql — À exécuter UNE fois dans phpMyAdmin (base mobile12, onglet SQL)
-- AVANT d'envoyer les nouveaux fichiers PHP.
-- Paiement réservé : le client bloque l'argent avant le travail, puis le libère après.
-- =============================================================
USE mobile12;

-- 1. Deux nouveaux états : « reserve » (argent bloqué) et « rembourse » (mission annulée)
ALTER TABLE Paiement
    MODIFY statut_paiement ENUM('en_attente', 'paye', 'echoue', 'reserve', 'rembourse') NOT NULL DEFAULT 'en_attente',
    ADD COLUMN date_reservation DATETIME DEFAULT NULL;

-- 2. Date de fin du travail : sans réponse du client, le paiement est libéré 3 jours après
ALTER TABLE Mission ADD COLUMN date_fin_travail DATETIME DEFAULT NULL;
