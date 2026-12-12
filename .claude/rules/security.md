# Regles de Securite

## 1. Protection des Donnees
- Interdiction stricte d'exposer des mots de passe ou des secrets en dur dans le code.
- Utilisation obligatoire du hachage pour les mots de passe.
- Validation systematique de toutes les entrees utilisateur pour prevention des injections SQL et XSS.

## 2. Gestion des Permissions
- Distinction stricte entre les privileges du delegue et ceux de l'eleve.
- Verification des permissions au niveau du serveur (backend) pour chaque route sensible.

## 3. Integrite des Donnees
- Prevention des doublons de presence via des contraintes de base de donnees ou des verifications backend.
- Mise en place d'une strategie de sauvegarde pour la base SQLite.
