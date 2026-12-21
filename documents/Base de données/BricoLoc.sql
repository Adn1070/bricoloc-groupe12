-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Hôte : localhost
-- Généré le : mar. 29 sep. 2026 à 23:49
-- Version du serveur : 10.4.28-MariaDB
-- Version de PHP : 8.2.4

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de données : `BricoLoc`
--

-- --------------------------------------------------------

--
-- Structure de la table `Avis`
--

CREATE TABLE `Avis` (
  `id` int(11) NOT NULL,
  `mission_id` int(11) NOT NULL,
  `auteur_id` int(11) NOT NULL,
  `note` int(11) NOT NULL CHECK (`note` between 1 and 5),
  `commentaire` text DEFAULT NULL,
  `date_creation` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `Avis`
--

INSERT INTO `Avis` (`id`, `mission_id`, `auteur_id`, `note`, `commentaire`, `date_creation`) VALUES
(1, 4, 3, 5, 'Tres bon travail, ponctuel et efficace, je recommande !', '2026-09-27 15:43:43'),
(2, 4, 4, 5, 'Client sympa, tout s est bien passe.', '2026-09-27 15:43:43');

-- --------------------------------------------------------

--
-- Structure de la table `Candidature`
--

CREATE TABLE `Candidature` (
  `id` int(11) NOT NULL,
  `mission_id` int(11) NOT NULL,
  `bricoleur_id` int(11) NOT NULL,
  `statut` enum('en_attente','acceptee','refusee') NOT NULL DEFAULT 'en_attente',
  `date_candidature` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `Candidature`
--

INSERT INTO `Candidature` (`id`, `mission_id`, `bricoleur_id`, `statut`, `date_candidature`) VALUES
(1, 1, 2, 'acceptee', '2026-09-27 15:43:43'),
(2, 1, 4, 'refusee', '2026-09-27 15:43:43'),
(3, 2, 2, 'en_attente', '2026-09-27 15:43:43'),
(4, 3, 4, 'en_attente', '2026-09-27 15:43:43'),
(5, 3, 2, 'en_attente', '2026-09-27 15:43:43'),
(6, 4, 4, 'acceptee', '2026-09-27 15:43:43');

-- --------------------------------------------------------

--
-- Structure de la table `Message`
--

CREATE TABLE `Message` (
  `id` int(11) NOT NULL,
  `mission_id` int(11) NOT NULL,
  `expediteur_id` int(11) NOT NULL,
  `contenu` text NOT NULL,
  `date_envoi` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `Message`
--

INSERT INTO `Message` (`id`, `mission_id`, `expediteur_id`, `contenu`, `date_envoi`) VALUES
(1, 1, 3, 'Bonjour ! Je suis interesse par votre mission, est-ce que le meuble est deja sur place ?', '2026-09-27 15:43:43'),
(2, 1, 1, 'Oui le meuble est deja livre, il faut juste le monter.', '2026-09-27 15:43:43'),
(3, 1, 3, 'Parfait, j ai l habitude des meubles IKEA, je peux passer demain apres-midi si ca vous va.', '2026-09-27 15:43:43'),
(4, 1, 1, 'Oui c est parfait, on se dit demain a 14h alors.', '2026-09-27 15:43:43');

-- --------------------------------------------------------

--
-- Structure de la table `Mission`
--

CREATE TABLE `Mission` (
  `id` int(11) NOT NULL,
  `client_id` int(11) NOT NULL,
  `titre` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `photo` varchar(255) DEFAULT NULL,
  `prix_propose` decimal(6,2) NOT NULL,
  `quartier` varchar(100) DEFAULT NULL,
  `adresse` varchar(255) DEFAULT NULL,
  `latitude` decimal(9,6) DEFAULT NULL,
  `longitude` decimal(9,6) DEFAULT NULL,
  `statut` enum('publiee','en_candidature','acceptee','en_cours','terminee','annulee') NOT NULL DEFAULT 'publiee',
  `date_creation` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `Mission`
--

INSERT INTO `Mission` (`id`, `client_id`, `titre`, `description`, `photo`, `prix_propose`, `quartier`, `adresse`, `latitude`, `longitude`, `statut`, `date_creation`) VALUES
(1, 3, 'Monter une armoire IKEA PAX', 'Armoire 2 portes, notice fournie, toutes les pieces sont la', 'pax.jpg', 50.00, 'Etterbeek', 'Rue de la Chasse 12', 50.837800, 4.389400, 'acceptee', '2026-09-27 15:43:43'),
(2, 5, 'Fixer une etagere murale', 'Etagere de 1m20, cheville deja fournie', 'etagere.jpg', 30.00, 'Uccle', 'Avenue Brugmann 45', 50.814000, 4.354000, 'publiee', '2026-09-27 15:43:43'),
(3, 1, 'Reparer une porte de placard', 'Charniere cassee, porte qui ferme mal', 'placard.jpg', 40.00, 'Ixelles', 'Chaussee de Boondael 78', 50.816800, 4.383800, 'en_candidature', '2026-09-27 15:43:43'),
(4, 3, 'Installer un lustre', 'Lustre achete, juste besoin du branchement et de la fixation', 'lustre.jpg', 60.00, 'Etterbeek', 'Rue de la Chasse 12', 50.837800, 4.389400, 'terminee', '2026-09-27 15:43:43'),
(5, 5, 'Monter un lit double', 'Lit 160x200 avec sommier, notice en anglais', 'lit.jpg', 70.00, 'Uccle', 'Avenue Brugmann 45', 50.814000, 4.354000, 'annulee', '2026-09-27 15:43:43');

-- --------------------------------------------------------

--
-- Structure de la table `Paiement`
--

CREATE TABLE `Paiement` (
  `id` int(11) NOT NULL,
  `mission_id` int(11) NOT NULL,
  `montant_total` decimal(6,2) NOT NULL,
  `commission` decimal(6,2) NOT NULL,
  `montant_bricoleur` decimal(6,2) NOT NULL,
  `statut_paiement` enum('en_attente','paye','echoue') NOT NULL DEFAULT 'en_attente',
  `date_paiement` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `Paiement`
--

INSERT INTO `Paiement` (`id`, `mission_id`, `montant_total`, `commission`, `montant_bricoleur`, `statut_paiement`, `date_paiement`) VALUES
(1, 1, 50.00, 7.50, 42.50, 'paye', '2026-09-25 14:30:00'),
(2, 4, 60.00, 9.00, 51.00, 'paye', '2026-09-20 10:15:00');

-- --------------------------------------------------------

--
-- Structure de la table `Utilisateur`
--

CREATE TABLE `Utilisateur` (
  `id` int(11) NOT NULL,
  `nom` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `mot_de_passe` varchar(255) NOT NULL,
  `telephone` varchar(20) DEFAULT NULL,
  `quartier` varchar(100) DEFAULT NULL,
  `role` enum('client','bricoleur','les_deux') NOT NULL DEFAULT 'les_deux',
  `note_moyenne` decimal(3,2) DEFAULT NULL,
  `date_creation` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `Utilisateur`
--

INSERT INTO `Utilisateur` (`id`, `nom`, `email`, `mot_de_passe`, `telephone`, `quartier`, `role`, `note_moyenne`, `date_creation`) VALUES
(1, 'Adnane El Filali', 'adnane@test.com', 'hash1', '0470111111', 'Ixelles', 'les_deux', 4.80, '2026-09-27 15:43:42'),
(2, 'Sami Benali', 'sami@test.com', 'hash2', '0470222222', 'Schaerbeek', 'bricoleur', 4.60, '2026-09-27 15:43:42'),
(3, 'Léa Dupont', 'lea@test.com', 'hash3', '0470333333', 'Etterbeek', 'client', NULL, '2026-09-27 15:43:42'),
(4, 'Karim Haddad', 'karim@test.com', 'hash4', '0470444444', 'Ixelles', 'bricoleur', 4.90, '2026-09-27 15:43:42'),
(5, 'Sophie Martin', 'sophie@test.com', 'hash5', '0470555555', 'Uccle', 'client', NULL, '2026-09-27 15:43:42');

--
-- Index pour les tables déchargées
--

--
-- Index pour la table `Avis`
--
ALTER TABLE `Avis`
  ADD PRIMARY KEY (`id`),
  ADD KEY `mission_id` (`mission_id`),
  ADD KEY `auteur_id` (`auteur_id`);

--
-- Index pour la table `Candidature`
--
ALTER TABLE `Candidature`
  ADD PRIMARY KEY (`id`),
  ADD KEY `mission_id` (`mission_id`),
  ADD KEY `bricoleur_id` (`bricoleur_id`);

--
-- Index pour la table `Message`
--
ALTER TABLE `Message`
  ADD PRIMARY KEY (`id`),
  ADD KEY `mission_id` (`mission_id`),
  ADD KEY `expediteur_id` (`expediteur_id`);

--
-- Index pour la table `Mission`
--
ALTER TABLE `Mission`
  ADD PRIMARY KEY (`id`),
  ADD KEY `client_id` (`client_id`);

--
-- Index pour la table `Paiement`
--
ALTER TABLE `Paiement`
  ADD PRIMARY KEY (`id`),
  ADD KEY `mission_id` (`mission_id`);

--
-- Index pour la table `Utilisateur`
--
ALTER TABLE `Utilisateur`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT pour les tables déchargées
--

--
-- AUTO_INCREMENT pour la table `Avis`
--
ALTER TABLE `Avis`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT pour la table `Candidature`
--
ALTER TABLE `Candidature`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT pour la table `Message`
--
ALTER TABLE `Message`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT pour la table `Mission`
--
ALTER TABLE `Mission`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT pour la table `Paiement`
--
ALTER TABLE `Paiement`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT pour la table `Utilisateur`
--
ALTER TABLE `Utilisateur`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Contraintes pour les tables déchargées
--

--
-- Contraintes pour la table `Avis`
--
ALTER TABLE `Avis`
  ADD CONSTRAINT `avis_ibfk_1` FOREIGN KEY (`mission_id`) REFERENCES `Mission` (`id`),
  ADD CONSTRAINT `avis_ibfk_2` FOREIGN KEY (`auteur_id`) REFERENCES `Utilisateur` (`id`);

--
-- Contraintes pour la table `Candidature`
--
ALTER TABLE `Candidature`
  ADD CONSTRAINT `candidature_ibfk_1` FOREIGN KEY (`mission_id`) REFERENCES `Mission` (`id`),
  ADD CONSTRAINT `candidature_ibfk_2` FOREIGN KEY (`bricoleur_id`) REFERENCES `Utilisateur` (`id`);

--
-- Contraintes pour la table `Message`
--
ALTER TABLE `Message`
  ADD CONSTRAINT `message_ibfk_1` FOREIGN KEY (`mission_id`) REFERENCES `Mission` (`id`),
  ADD CONSTRAINT `message_ibfk_2` FOREIGN KEY (`expediteur_id`) REFERENCES `Utilisateur` (`id`);

--
-- Contraintes pour la table `Mission`
--
ALTER TABLE `Mission`
  ADD CONSTRAINT `mission_ibfk_1` FOREIGN KEY (`client_id`) REFERENCES `Utilisateur` (`id`);

--
-- Contraintes pour la table `Paiement`
--
ALTER TABLE `Paiement`
  ADD CONSTRAINT `paiement_ibfk_1` FOREIGN KEY (`mission_id`) REFERENCES `Mission` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
