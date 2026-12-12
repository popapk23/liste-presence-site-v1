# Cahier des Charges - Systeme de Gestion des Presences Etudiantes

## 1. Objectif Global
Concevoir une application web locale permettant de gerer les presences des etudiants lors de seances de cours. L'application doit fonctionner en reseau local (Wi-Fi) sans necessite de connexion Internet.

## 2. Perimetre Fonctionnel

### Espace Eleve
- Connexion : Authentification via un identifiant fourni par le delegue.
- Confirmation de Presence : Interface simple permettant a l'eleve de confirmer sa presence lors d'une seance active.
- Securite : Empecher les confirmations multiples pour une meme seance.

### Espace Delegue
- Gestion des Utilisateurs : Importation ou creation de la liste des eleves.
- Gestion des Seances : Creation, ouverture et fermeture des sessions de presence.
- Suivi en Temps Reel : Visualisation des etudiants ayant confirme leur presence.
- Generation de Rapports : Exportation des listes de presence au format PDF.

## 3. Specifications Techniques

### Stack Technologique
- Frontend : React avec Tailwind CSS.
- Backend : Node.js avec Express.
- Base de donnees : SQLite (pour la simplicite et la portabilite locale).
- Conteneurisation : Docker et Docker Compose pour un deploiement rapide et isole.

### Infrastructure Reseau
- Acces local via Wi-Fi.
- Pas de dependance a des services Cloud externes.

## 4. Securite et Qualite
- Authentification : Mots de passe haches.
- Permissions : Distinction stricte entre les droits du delegue et ceux de l'eleve.
- Integrite : Prevention des doublons de presence et gestion des sauvegardes de la base SQLite.
- Qualite : Validation systematique via tests unitaires et tests de bout en bout (E2E).

## 5. Livrables Attendus
- Code source complet (Frontend et Backend).
- Documentation technique (/docs/arch/).
- Guide operationnel (CLAUDE.md).
- Configuration Docker pour le deploiement.
