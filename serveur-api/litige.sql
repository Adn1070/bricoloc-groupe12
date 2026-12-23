-- =============================================================
-- litige.sql — À exécuter UNE fois dans phpMyAdmin (base mobile12, onglet SQL)
-- AVANT d'envoyer les nouveaux fichiers PHP.
-- Litiges : le client signale un problème, l'argent reste bloqué, l'équipe tranche.
-- =============================================================
USE mobile12;

-- 1. Nouvel état du paiement : « litige » (bloqué tant que l'équipe n'a pas décidé)
ALTER TABLE Paiement
    MODIFY statut_paiement ENUM('en_attente', 'paye', 'echoue', 'reserve', 'rembourse', 'litige') NOT NULL DEFAULT 'en_attente';

-- 2. Les litiges : un seul par mission (UNIQUE)
CREATE TABLE IF NOT EXISTS Litige (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mission_id INT NOT NULL UNIQUE,
    motif ENUM('pas_fini', 'mal_fait', 'absent', 'degats', 'autre') NOT NULL,
    description VARCHAR(500) NOT NULL,
    photo_url VARCHAR(255) DEFAULT NULL,
    reponse VARCHAR(500) DEFAULT NULL,
    statut ENUM('ouvert', 'paye', 'rembourse') NOT NULL DEFAULT 'ouvert',
    note_decision VARCHAR(300) DEFAULT NULL,
    date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_reponse DATETIME DEFAULT NULL,
    date_decision DATETIME DEFAULT NULL,
    FOREIGN KEY (mission_id) REFERENCES Mission(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
