-- =========================================
-- BRICOLOC — Schéma SQL — Groupe 12
-- Application mobile de mise en relation locale pour petits services de bricolage
-- =========================================

-- Suppression des tables existantes (ordre inverse des dépendances)
DROP TABLE IF EXISTS Message;
DROP TABLE IF EXISTS Avis;
DROP TABLE IF EXISTS Paiement;
DROP TABLE IF EXISTS Candidature;
DROP TABLE IF EXISTS Mission;
DROP TABLE IF EXISTS Utilisateur;

-- =========================================
-- Création des tables
-- =========================================

CREATE TABLE Utilisateur (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,
    telephone VARCHAR(20),
    quartier VARCHAR(100),
    role ENUM('client', 'bricoleur', 'les_deux') NOT NULL DEFAULT 'les_deux',
    note_moyenne DECIMAL(3,2) DEFAULT NULL,
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE Mission (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    titre VARCHAR(150) NOT NULL,
    description TEXT,
    photo VARCHAR(255),
    prix_propose DECIMAL(6,2) NOT NULL,
    quartier VARCHAR(100),
    adresse VARCHAR(255),
    latitude DECIMAL(9,6),
    longitude DECIMAL(9,6),
    statut ENUM('publiee', 'en_candidature', 'acceptee', 'en_cours', 'terminee', 'annulee') NOT NULL DEFAULT 'publiee',
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES Utilisateur(id)
);

CREATE TABLE Candidature (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mission_id INT NOT NULL,
    bricoleur_id INT NOT NULL,
    statut ENUM('en_attente', 'acceptee', 'refusee') NOT NULL DEFAULT 'en_attente',
    date_candidature DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES Mission(id),
    FOREIGN KEY (bricoleur_id) REFERENCES Utilisateur(id)
);

CREATE TABLE Paiement (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mission_id INT NOT NULL,
    montant_total DECIMAL(6,2) NOT NULL,
    commission DECIMAL(6,2) NOT NULL,
    montant_bricoleur DECIMAL(6,2) NOT NULL,
    statut_paiement ENUM('en_attente', 'paye', 'echoue') NOT NULL DEFAULT 'en_attente',
    date_paiement DATETIME DEFAULT NULL,
    FOREIGN KEY (mission_id) REFERENCES Mission(id)
);

CREATE TABLE Avis (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mission_id INT NOT NULL,
    auteur_id INT NOT NULL,
    note INT NOT NULL CHECK (note BETWEEN 1 AND 5),
    commentaire TEXT,
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES Mission(id),
    FOREIGN KEY (auteur_id) REFERENCES Utilisateur(id)
);

CREATE TABLE Message (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mission_id INT NOT NULL,
    expediteur_id INT NOT NULL,
    contenu TEXT NOT NULL,
    date_envoi DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES Mission(id),
    FOREIGN KEY (expediteur_id) REFERENCES Utilisateur(id)
);

-- =========================================
-- Données de test
-- =========================================

INSERT INTO Utilisateur (nom, email, mot_de_passe, telephone, quartier, role, note_moyenne) VALUES
('Sophie Martin', 'sophie.martin@test.be', 'hash123', '+32470111222', 'Ixelles', 'client', NULL),
('Karim Benali', 'karim.benali@test.be', 'hash456', '+32470333444', 'Ixelles', 'bricoleur', 4.50),
('Julie Dubois', 'julie.dubois@test.be', 'hash789', '+32470555666', 'Etterbeek', 'les_deux', 4.80),
('Yassine El Amrani', 'yassine.elamrani@test.be', 'hash000', '+32470777888', 'Ixelles', 'bricoleur', 3.90);

INSERT INTO Mission (client_id, titre, description, photo, prix_propose, quartier, adresse, latitude, longitude, statut) VALUES
(1, 'Monter une armoire IKEA', 'Armoire 2 portes à monter, notice fournie, environ 1h de travail.', 'armoire.jpg', 15.00, 'Ixelles', 'Rue de la Paix 12, 1050 Ixelles', 50.8333, 4.3667, 'en_candidature'),
(1, 'Fixer une étagère murale', 'Étagère à fixer au mur, perceuse nécessaire.', 'etagere.jpg', 10.00, 'Ixelles', 'Rue de la Paix 12, 1050 Ixelles', 50.8333, 4.3667, 'publiee'),
(3, 'Réparer une chaise', 'Pied de chaise cassé à recoller/revisser.', 'chaise.jpg', 8.00, 'Etterbeek', 'Avenue des Celtes 5, 1040 Etterbeek', 50.8400, 4.3900, 'terminee');

INSERT INTO Candidature (mission_id, bricoleur_id, statut) VALUES
(1, 2, 'refusee'),
(1, 4, 'en_attente'),
(3, 2, 'acceptee');

INSERT INTO Paiement (mission_id, montant_total, commission, montant_bricoleur, statut_paiement, date_paiement) VALUES
(3, 8.00, 1.20, 6.80, 'paye', '2026-09-20 14:30:00');

INSERT INTO Avis (mission_id, auteur_id, note, commentaire) VALUES
(3, 3, 5, 'Karim a été rapide et efficace, chaise comme neuve !'),
(3, 2, 5, 'Julie très sympa, mission claire et facile.');

INSERT INTO Message (mission_id, expediteur_id, contenu) VALUES
(3, 3, 'Bonjour, je suis dispo ce samedi matin si ça vous va.'),
(3, 2, 'Parfait, je passe vers 10h.'),
(3, 3, 'Super, à tout à l''heure !');
