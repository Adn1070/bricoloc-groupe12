-- Vérification d'identité (carte d'identité) — à exécuter une fois dans phpMyAdmin (base mobile12)
USE mobile12;
ALTER TABLE Utilisateur
    ADD COLUMN identite_statut ENUM('aucune', 'verifiee', 'refusee') NOT NULL DEFAULT 'aucune',
    ADD COLUMN identite_recto VARCHAR(100) NULL,   -- nom du fichier (jamais une adresse publique)
    ADD COLUMN identite_verso VARCHAR(100) NULL,
    ADD COLUMN identite_date DATETIME NULL;         -- date de la vérification
