# Architecture Backend - Node.js & Express

## 1. Structure du Projet (/backend)
- `/backend/routes`: Definitions des points d'entree API.
- `/backend/controllers`: Logique de reception des requetes et preparation des reponses.
- `/backend/services`: Logique metier pure et interactions avec la base de donnees.
- `/backend/middlewares`: Filtres de securite (Auth, Validation).
- `/backend/config`: Configuration de la DB et variables d'environnement.
- `/backend/middlewares/requestLogger.js`: Journalisation de chaque requête HTTP.
- `/backend/utils/logger.js`: Journalisation applicative, audit et erreurs dans `/logs` (JSON Lines, rotation quotidienne, champs sensibles masqués).

## 2. Endpoints API (Plan)

### Utilisateurs (Delegue)
- `POST /api/users`: Creation d'un compte eleve.
- `POST /api/users/import`: Importation massive d'eleves (CSV/JSON).
- `GET /api/users`: Liste de tous les eleves.

### Auth
- `POST /api/auth/login`: Authentification et retour d'un jeton de session.

### Sessions (Délégué)
- `POST /api/sessions`: Création d'une séance.
- `PUT /api/sessions/:id/toggle`: Ouvrir/Fermer l'accès aux confirmations.
- `GET /api/sessions/:id/presences`: Liste des étudiants présents.
- `GET /api/sessions/:id/export`: Génération du PDF de présence.

### Présences (Élève)
- `POST /api/presences/confirm`: Confirmation de présence pour la séance active.
- `GET /api/presences/my-history`: Historique des présences de l'élève.

## 3. Flux de Donnees
Requête $\rightarrow$ Route $\rightarrow$ Middleware (Auth) $\rightarrow$ Controller $\rightarrow$ Service $\rightarrow$ DB $\rightarrow$ Retour inverse.
