-- =====================================================================
-- BRICOLOC — Schéma SQL — Groupe 12 — Version 2 (2e soumission)
-- Application mobile de mise en relation locale pour petits services de bricolage
-- SGBD cible : MySQL 8 / MariaDB 10.6+ (XAMPP, phpMyAdmin)
-- =====================================================================
-- Changements par rapport à la version 1 (détail dans le PDF des changements) :
--   - 3 nouvelles tables : Photo_Mission, Favori, Notification (9 tables au total)
--   - Utilisateur : photo_profil, latitude/longitude de la zone, push_token
--   - Mission : bricoleur_id (bricoleur retenu), duree_estimee, materiel,
--               date_rendez_vous, nouveau statut 'realisee' ; photo -> Photo_Mission
--   - Candidature : message, disponibilite, tarif_propose, une seule candidature
--                   par bricoleur et par mission
--   - Paiement : taux_commission (15 %), moyen_paiement, stripe_payment_id,
--                un seul paiement par mission
--   - Avis : destinataire_id (personne notée), un seul avis par auteur et par mission
--   - Message : destinataire_id, type (texte / image / systeme), image_url, lu
--   - Contraintes : CHECK, UNIQUE, index, ON DELETE CASCADE / SET NULL, utf8mb4
--   - note_moyenne calculée automatiquement par un trigger après chaque avis
-- =====================================================================

-- Optionnel en local (XAMPP) : créer et sélectionner la base
-- CREATE DATABASE IF NOT EXISTS bricoloc CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE bricoloc;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Suppression des tables existantes (ordre inverse des dépendances)
DROP TRIGGER IF EXISTS trg_avis_note_moyenne;
DROP TABLE IF EXISTS Notification;
DROP TABLE IF EXISTS Favori;
DROP TABLE IF EXISTS Message;
DROP TABLE IF EXISTS Avis;
DROP TABLE IF EXISTS Paiement;
DROP TABLE IF EXISTS Candidature;
DROP TABLE IF EXISTS Photo_Mission;
DROP TABLE IF EXISTS Mission;
DROP TABLE IF EXISTS Utilisateur;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================================
-- Création des tables
-- =====================================================================

-- Utilisateur : client, bricoleur ou les deux
CREATE TABLE Utilisateur (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,              -- hash bcrypt (password_hash en PHP)
    telephone VARCHAR(20),                           -- contact WhatsApp
    photo_profil VARCHAR(255) DEFAULT NULL,          -- chemin ou URL de l'image
    quartier VARCHAR(100),                           -- zone affichée (« Ma zone »)
    latitude DECIMAL(9,6) DEFAULT NULL,              -- centre de la zone (distance, filtre < X km)
    longitude DECIMAL(9,6) DEFAULT NULL,
    role ENUM('client', 'bricoleur', 'les_deux') NOT NULL DEFAULT 'les_deux',
    note_moyenne DECIMAL(3,2) DEFAULT NULL,          -- mise à jour par le trigger trg_avis_note_moyenne
    push_token VARCHAR(255) DEFAULT NULL,            -- jeton Expo pour les notifications push
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mission publiée par un client
CREATE TABLE Mission (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    bricoleur_id INT DEFAULT NULL,                   -- bricoleur retenu (NULL tant qu'aucune candidature n'est acceptée)
    titre VARCHAR(150) NOT NULL,
    description TEXT,
    prix_propose DECIMAL(6,2) NOT NULL,
    duree_estimee ENUM('moins_1h', 'environ_2h', 'demi_journee') DEFAULT NULL,
    materiel ENUM('fourni', 'a_apporter') NOT NULL DEFAULT 'fourni',
    quartier VARCHAR(100),
    adresse VARCHAR(255),                            -- adresse exacte, communiquée après acceptation
    latitude DECIMAL(9,6),
    longitude DECIMAL(9,6),
    statut ENUM('publiee', 'en_candidature', 'acceptee', 'en_cours', 'realisee', 'terminee', 'annulee')
        NOT NULL DEFAULT 'publiee',
    date_rendez_vous DATETIME DEFAULT NULL,
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_mission_prix CHECK (prix_propose > 0),
    CONSTRAINT fk_mission_client FOREIGN KEY (client_id) REFERENCES Utilisateur(id) ON DELETE CASCADE,
    CONSTRAINT fk_mission_bricoleur FOREIGN KEY (bricoleur_id) REFERENCES Utilisateur(id) ON DELETE SET NULL,
    INDEX idx_mission_statut (statut),
    INDEX idx_mission_quartier (quartier)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Photos d'une mission (jusqu'à 3, carrousel « 1/3 » dans l'app)
CREATE TABLE Photo_Mission (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mission_id INT NOT NULL,
    url VARCHAR(255) NOT NULL,
    ordre TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT chk_photo_ordre CHECK (ordre BETWEEN 1 AND 3),
    CONSTRAINT uq_photo_ordre UNIQUE (mission_id, ordre),
    CONSTRAINT fk_photo_mission FOREIGN KEY (mission_id) REFERENCES Mission(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Candidature d'un bricoleur à une mission (écran « Ma candidature »)
CREATE TABLE Candidature (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mission_id INT NOT NULL,
    bricoleur_id INT NOT NULL,
    message VARCHAR(500) DEFAULT NULL,
    disponibilite ENUM('aujourdhui', 'demain', 'cette_semaine') NOT NULL,
    tarif_propose DECIMAL(6,2) DEFAULT NULL,         -- facultatif, le prix final est fixé par le client
    statut ENUM('en_attente', 'acceptee', 'refusee') NOT NULL DEFAULT 'en_attente',
    date_candidature DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_candidature UNIQUE (mission_id, bricoleur_id),
    CONSTRAINT fk_candidature_mission FOREIGN KEY (mission_id) REFERENCES Mission(id) ON DELETE CASCADE,
    CONSTRAINT fk_candidature_bricoleur FOREIGN KEY (bricoleur_id) REFERENCES Utilisateur(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Paiement d'une mission (un seul par mission, commission de 15 %)
CREATE TABLE Paiement (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mission_id INT NOT NULL UNIQUE,
    montant_total DECIMAL(6,2) NOT NULL,
    taux_commission DECIMAL(4,2) NOT NULL DEFAULT 15.00,   -- en %
    commission DECIMAL(6,2) NOT NULL,
    montant_bricoleur DECIMAL(6,2) NOT NULL,
    moyen_paiement ENUM('carte', 'paypal', 'apple_pay') DEFAULT NULL,
    stripe_payment_id VARCHAR(100) DEFAULT NULL,           -- référence Stripe (mode test)
    statut_paiement ENUM('en_attente', 'paye', 'echoue') NOT NULL DEFAULT 'en_attente',
    date_paiement DATETIME DEFAULT NULL,
    CONSTRAINT chk_paiement_montants CHECK (montant_bricoleur = montant_total - commission),
    CONSTRAINT fk_paiement_mission FOREIGN KEY (mission_id) REFERENCES Mission(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Avis laissé après une mission (client -> bricoleur et bricoleur -> client)
CREATE TABLE Avis (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mission_id INT NOT NULL,
    auteur_id INT NOT NULL,
    destinataire_id INT NOT NULL,                    -- personne notée
    note TINYINT NOT NULL,
    commentaire VARCHAR(300) DEFAULT NULL,
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_avis_note CHECK (note BETWEEN 1 AND 5),
    -- auteur_id <> destinataire_id est vérifié par l'API (MySQL 8 refuse un CHECK sur une colonne avec ON DELETE CASCADE)
    CONSTRAINT uq_avis UNIQUE (mission_id, auteur_id),
    CONSTRAINT fk_avis_mission FOREIGN KEY (mission_id) REFERENCES Mission(id) ON DELETE CASCADE,
    CONSTRAINT fk_avis_auteur FOREIGN KEY (auteur_id) REFERENCES Utilisateur(id) ON DELETE CASCADE,
    CONSTRAINT fk_avis_destinataire FOREIGN KEY (destinataire_id) REFERENCES Utilisateur(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Message du chat lié à une mission
CREATE TABLE Message (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mission_id INT NOT NULL,
    expediteur_id INT NOT NULL,
    destinataire_id INT NOT NULL,
    type ENUM('texte', 'image', 'systeme') NOT NULL DEFAULT 'texte',
    contenu TEXT DEFAULT NULL,                       -- texte du message ou de l'étape (systeme)
    image_url VARCHAR(255) DEFAULT NULL,             -- photo envoyée (type = 'image')
    lu BOOLEAN NOT NULL DEFAULT FALSE,               -- badge des messages non lus
    date_envoi DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_message_contenu CHECK (contenu IS NOT NULL OR image_url IS NOT NULL),
    CONSTRAINT fk_message_mission FOREIGN KEY (mission_id) REFERENCES Mission(id) ON DELETE CASCADE,
    CONSTRAINT fk_message_expediteur FOREIGN KEY (expediteur_id) REFERENCES Utilisateur(id) ON DELETE CASCADE,
    CONSTRAINT fk_message_destinataire FOREIGN KEY (destinataire_id) REFERENCES Utilisateur(id) ON DELETE CASCADE,
    INDEX idx_message_conversation (mission_id, date_envoi),
    INDEX idx_message_non_lus (destinataire_id, lu)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Missions mises en favori (cœur sur les cartes)
CREATE TABLE Favori (
    utilisateur_id INT NOT NULL,
    mission_id INT NOT NULL,
    date_ajout DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (utilisateur_id, mission_id),
    CONSTRAINT fk_favori_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES Utilisateur(id) ON DELETE CASCADE,
    CONSTRAINT fk_favori_mission FOREIGN KEY (mission_id) REFERENCES Mission(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Historique des notifications envoyées (avec vibration dans l'app)
CREATE TABLE Notification (
    id INT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id INT NOT NULL,
    mission_id INT DEFAULT NULL,
    type ENUM('nouvelle_candidature', 'candidature_acceptee', 'candidature_refusee', 'nouveau_message',
              'mission_demarree', 'mission_realisee', 'paiement_recu', 'nouvel_avis', 'securite_compte') NOT NULL,
    titre VARCHAR(100) NOT NULL,
    contenu VARCHAR(255) NOT NULL,
    lue BOOLEAN NOT NULL DEFAULT FALSE,
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notification_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES Utilisateur(id) ON DELETE CASCADE,
    CONSTRAINT fk_notification_mission FOREIGN KEY (mission_id) REFERENCES Mission(id) ON DELETE SET NULL,
    INDEX idx_notification_utilisateur (utilisateur_id, lue)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- Trigger : recalcule la note moyenne de la personne notée après chaque avis
-- =====================================================================
CREATE TRIGGER trg_avis_note_moyenne
AFTER INSERT ON Avis
FOR EACH ROW
    UPDATE Utilisateur
    SET note_moyenne = (SELECT ROUND(AVG(note), 2) FROM Avis WHERE destinataire_id = NEW.destinataire_id)
    WHERE id = NEW.destinataire_id;

-- =====================================================================
-- Données de test (Bruxelles)
-- Mot de passe de tous les comptes de test : Bricoloc2026!
-- =====================================================================

INSERT INTO Utilisateur (nom, email, mot_de_passe, telephone, photo_profil, quartier, latitude, longitude, role) VALUES
('Sophie Martin',     'sophie.martin@test.be',     '$2y$10$OVBnOP4Ozn25Y/sgglgCbO.O3riJ0Vcw.rPKSe5ATy9/laAgntWqi', '+32470111222', NULL,                 'Ixelles',      50.833300, 4.366700, 'client'),
('Karim Benali',      'karim.benali@test.be',      '$2y$10$OVBnOP4Ozn25Y/sgglgCbO.O3riJ0Vcw.rPKSe5ATy9/laAgntWqi', '+32470333444', 'profils/karim.jpg',  'Ixelles',      50.827400, 4.372000, 'bricoleur'),
('Julie Dubois',      'julie.dubois@test.be',      '$2y$10$OVBnOP4Ozn25Y/sgglgCbO.O3riJ0Vcw.rPKSe5ATy9/laAgntWqi', '+32470555666', NULL,                 'Etterbeek',    50.835200, 4.389000, 'les_deux'),
('Yassine El Amrani', 'yassine.elamrani@test.be',  '$2y$10$OVBnOP4Ozn25Y/sgglgCbO.O3riJ0Vcw.rPKSe5ATy9/laAgntWqi', '+32470777888', NULL,                 'Schaerbeek',   50.867000, 4.373000, 'bricoleur'),
('Thomas Dupont',     'thomas.dupont@test.be',     '$2y$10$OVBnOP4Ozn25Y/sgglgCbO.O3riJ0Vcw.rPKSe5ATy9/laAgntWqi', '+32470999000', 'profils/thomas.jpg', 'Saint-Gilles', 50.827400, 4.345300, 'bricoleur');

-- Missions couvrant les différents statuts, pour tester les écrans
INSERT INTO Mission (client_id, bricoleur_id, titre, description, prix_propose, duree_estimee, materiel, quartier, adresse, latitude, longitude, statut, date_rendez_vous) VALUES
(1, NULL, 'Monter une armoire IKEA',    'Armoire PAX 2 portes, livrée hier, notice fournie. Il faut environ 2h.',  50.00, 'environ_2h',   'fourni',     'Ixelles',   'Rue de la Paix 12, 1050 Ixelles',        50.833300, 4.366700, 'en_candidature', NULL),
(1, NULL, 'Fixer une étagère murale',   'Étagère de 1m20 à fixer sur un mur en brique, perceuse nécessaire.',      30.00, 'moins_1h',     'a_apporter', 'Ixelles',   'Rue de la Paix 12, 1050 Ixelles',        50.833300, 4.366700, 'publiee',        NULL),
(3, 2,    'Réparer une chaise',         'Pied de chaise cassé à recoller et revisser.',                            25.00, 'moins_1h',     'a_apporter', 'Etterbeek', 'Avenue des Celtes 5, 1040 Etterbeek',    50.840000, 4.390000, 'terminee',       '2026-10-24 10:00:00'),
(1, 5,    'Installer un lustre',        'Remplacer un plafonnier par un lustre, câblage déjà présent.',            60.00, 'environ_2h',   'fourni',     'Ixelles',   'Rue de la Paix 12, 1050 Ixelles',        50.833300, 4.366700, 'en_cours',       '2026-11-05 14:00:00'),
(3, 4,    'Monter un lit double',       'Lit avec sommier à lattes, notice en anglais.',                           45.00, 'environ_2h',   'fourni',     'Etterbeek', 'Avenue des Celtes 5, 1040 Etterbeek',    50.840000, 4.390000, 'realisee',       '2026-11-03 18:00:00'),
(1, NULL, 'Poser des tringles à rideaux','Deux tringles à poser dans le salon.',                                   20.00, 'moins_1h',     'a_apporter', 'Ixelles',   'Rue de la Paix 12, 1050 Ixelles',        50.833300, 4.366700, 'annulee',        NULL),
(1, 2,    'Réparer une porte',          'Porte de chambre qui frotte au sol, à raboter et régler.',                40.00, 'environ_2h',   'a_apporter', 'Ixelles',   'Rue de la Paix 12, 1050 Ixelles',        50.833300, 4.366700, 'terminee',       '2026-10-17 16:00:00');

INSERT INTO Photo_Mission (mission_id, url, ordre) VALUES
(1, 'missions/armoire-1.jpg', 1),
(1, 'missions/armoire-2.jpg', 2),
(3, 'missions/chaise.jpg',    1),
(4, 'missions/lustre.jpg',    1);

INSERT INTO Candidature (mission_id, bricoleur_id, message, disponibilite, tarif_propose, statut) VALUES
(1, 2, 'Bonjour ! J''ai déjà monté plusieurs armoires PAX, je peux passer demain.', 'demain',        NULL,  'en_attente'),
(1, 4, 'Disponible cette semaine en soirée.',                                        'cette_semaine', 45.00, 'en_attente'),
(3, 2, 'Je peux passer ce samedi matin.',                                            'cette_semaine', NULL,  'acceptee'),
(3, 4, 'Disponible aujourd''hui après 17h.',                                         'aujourdhui',    NULL,  'refusee'),
(4, 5, 'Électricité de base, pas de souci. J''apporte mon testeur.',                 'demain',        NULL,  'acceptee'),
(5, 4, 'Je connais bien ce modèle de lit.',                                          'aujourdhui',    NULL,  'acceptee'),
(7, 2, 'J''ai un rabot, je peux régler ça rapidement.',                              'demain',        NULL,  'acceptee');

-- Commission de 15 % : 25,00 -> 3,75 / 21,25 ; 40,00 -> 6,00 / 34,00 ; 45,00 -> 6,75 / 38,25
INSERT INTO Paiement (mission_id, montant_total, taux_commission, commission, montant_bricoleur, moyen_paiement, stripe_payment_id, statut_paiement, date_paiement) VALUES
(3, 25.00, 15.00, 3.75, 21.25, 'carte',  'pi_test_3QaB12xYz', 'paye',       '2026-10-24 11:15:00'),
(7, 40.00, 15.00, 6.00, 34.00, 'paypal', 'pi_test_3QcD34wVu', 'paye',       '2026-10-17 17:40:00'),
(5, 45.00, 15.00, 6.75, 38.25, NULL,     NULL,                'en_attente', NULL);

-- Les notes moyennes sont calculées par le trigger : Karim 4,50 ; Julie 5,00 ; Sophie 5,00
INSERT INTO Avis (mission_id, auteur_id, destinataire_id, note, commentaire) VALUES
(3, 3, 2, 5, 'Karim a été rapide et efficace, chaise comme neuve !'),
(3, 2, 3, 5, 'Julie très sympa, mission claire et facile.'),
(7, 1, 2, 4, 'Bon travail, la porte ferme parfaitement. Un peu de retard au rendez-vous.'),
(7, 2, 1, 5, 'Accueil parfait, tout était prêt.');

INSERT INTO Message (mission_id, expediteur_id, destinataire_id, type, contenu, image_url, lu) VALUES
(1, 2, 1, 'texte',   'Bonjour, les panneaux sont déjà dans la pièce où il faut monter l''armoire ?', NULL, FALSE),
(3, 3, 2, 'systeme', 'Candidature acceptée', NULL, TRUE),
(3, 3, 2, 'texte',   'Bonjour, je suis dispo ce samedi matin si ça vous va.', NULL, TRUE),
(3, 2, 3, 'texte',   'Parfait, je passe vers 10h.', NULL, TRUE),
(3, 3, 2, 'texte',   'Super, à tout à l''heure !', NULL, TRUE),
(4, 1, 5, 'systeme', 'Rendez-vous fixé : 5 novembre à 14h', NULL, TRUE),
(4, 1, 5, 'image',   NULL, 'messages/plafonnier.jpg', TRUE),
(4, 5, 1, 'texte',   'Merci pour la photo, c''est plus clair !', NULL, FALSE);

INSERT INTO Favori (utilisateur_id, mission_id) VALUES
(2, 2),
(4, 1);

INSERT INTO Notification (utilisateur_id, mission_id, type, titre, contenu, lue) VALUES
(1, 1, 'nouvelle_candidature', 'Nouvelle candidature',  'Karim B. a candidaté à votre mission « Monter une armoire IKEA »', FALSE),
(1, 1, 'nouvelle_candidature', 'Nouvelle candidature',  'Yassine E. a candidaté à votre mission « Monter une armoire IKEA »', FALSE),
(5, 4, 'candidature_acceptee', 'Candidature acceptée', 'Le client a accepté votre candidature pour la mission « Installer un lustre » !', TRUE),
(4, 3, 'candidature_refusee',  'Candidature refusée',  'Votre candidature pour « Réparer une chaise » n''a pas été retenue.', TRUE),
(2, 3, 'paiement_recu',        'Paiement reçu',        '21,25 € ont été versés pour « Réparer une chaise ».', TRUE),
(2, 3, 'nouvel_avis',          'Nouvel avis',          'Julie D. vous a laissé un avis 5 étoiles.', FALSE),
(3, 5, 'mission_realisee',     'Mission réalisée',     'Yassine E. a signalé la fin du travail pour « Monter un lit double ».', FALSE);
