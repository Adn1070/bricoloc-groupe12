-- =============================================================
-- favoris_cgu.sql — À exécuter UNE fois dans phpMyAdmin (base mobile12, onglet SQL)
-- 1. Bricoleurs favoris d'un utilisateur
-- 2. Date d'acceptation des conditions générales à l'inscription
-- =============================================================

CREATE TABLE IF NOT EXISTS Favori_Bricoleur (
    utilisateur_id INT NOT NULL,                     -- qui ajoute le favori
    bricoleur_id INT NOT NULL,                       -- le bricoleur mis en favori
    date_ajout DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (utilisateur_id, bricoleur_id),
    CONSTRAINT fk_fav_b_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES Utilisateur(id) ON DELETE CASCADE,
    CONSTRAINT fk_fav_b_bricoleur FOREIGN KEY (bricoleur_id) REFERENCES Utilisateur(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE Utilisateur ADD COLUMN date_cgu DATETIME DEFAULT NULL;
