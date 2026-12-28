-- =============================================================
-- support_compte.sql — À exécuter UNE fois dans phpMyAdmin (base mobile12, onglet SQL)
-- AVANT d'envoyer les nouveaux fichiers PHP.
-- 1. Suppression du compte par l'utilisateur
-- 2. Demandes envoyées au support depuis l'app
-- =============================================================
USE mobile12;

-- 1. Compte supprimé : la ligne reste (sans aucune donnée personnelle) pour ne pas casser
--    l'historique des autres (missions terminées, paiements, avis)
ALTER TABLE Utilisateur ADD COLUMN date_suppression DATETIME DEFAULT NULL;

-- 2. Demandes au support, avec la réponse de l'équipe
CREATE TABLE IF NOT EXISTS Demande_Support (
    id INT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id INT NOT NULL,
    sujet ENUM('compte', 'mission', 'paiement', 'bug', 'autre') NOT NULL,
    message VARCHAR(1000) NOT NULL,
    reponse VARCHAR(1000) DEFAULT NULL,
    reponse_vue BOOLEAN NOT NULL DEFAULT FALSE,       -- FALSE = « nouvelle réponse » dans le profil
    date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_reponse DATETIME DEFAULT NULL,
    FOREIGN KEY (utilisateur_id) REFERENCES Utilisateur(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
