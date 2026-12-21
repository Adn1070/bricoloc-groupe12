-- Mot de passe oublié : code à 6 chiffres envoyé par e-mail (stocké hashé)
ALTER TABLE Utilisateur
  ADD COLUMN mdp_code VARCHAR(255) NULL,
  ADD COLUMN mdp_code_expire DATETIME NULL,
  ADD COLUMN mdp_code_essais TINYINT UNSIGNED NOT NULL DEFAULT 0;
