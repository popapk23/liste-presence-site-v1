# Spécifications Techniques de l'API Backend - Liste Présence

Ce document définit l'interface de programmation (API) du serveur Backend. Il constitue la référence technique pour le développement du Frontend et la maintenance du système.

## 1. Introduction

L'API est développée avec Node.js et Express, utilisant SQLite pour la persistance des données.

- **URL de base :** `http://localhost:3000/api`
- **Format d'échange :** JSON
- **Encodage :** UTF-8

### Authentification JWT
L'accès aux routes protégées nécessite un jeton JSON Web Token (JWT).
- **Mécanisme :** Le jeton est obtenu via l'endpoint `/auth/login`.
- **Transmission :** Le jeton doit être inclus dans le header HTTP `Authorization` selon le format suivant :
  `Authorization: Bearer <token>`
- **Validité :** Le jeton expire après 24 heures.

---

## 2. Catalogue des Endpoints

### 2.1 Authentification
| Endpoint | Méthode | Accès | Description |
| :--- | :--- | :--- | :--- |
| `/auth/login` | `POST` | Public | Authentification d'un utilisateur |

**Requête : `POST /auth/login`**
```json
{
  "username": "nom_utilisateur",
  "password": "mot_de_passe"
}
```
**Réponse : `200 OK`**
```json
{
  "token": "eyJhbGciOi...",
  "user": {
    "id": 1,
    "username": "nom_utilisateur",
    "role": "delegue"
  }
}
```

### 2.2 Gestion des Utilisateurs
| Endpoint | Méthode | Accès | Description |
| :--- | :--- | :--- | :--- |
| `/users` | `POST` | Délégué | Création d'un nouvel utilisateur |
| `/users` | `GET` | Délégué | Récupération de la liste des utilisateurs |
| `/users/import` | `POST` | Délégué | Importation massive d'utilisateurs via JSON |
| `/users/:id` | `PUT` | Délégué ou propriétaire | Modification d'un utilisateur (username et/ou password) |
| `/users/:id` | `DELETE` | Délégué | Suppression d'un utilisateur (et de ses présences) |

**Requête : `POST /users`**
```json
{
  "username": "élève1",
  "password": "password123",
  "role": "eleve"
}
```
**Réponse : `201 Created`**
```json
{
  "id": 2,
  "username": "élève1",
  "role": "eleve"
}
```

**Réponse : `GET /users` (`200 OK`)**
```json
[
  {
    "id": 1,
    "username": "delegue_admin",
    "role": "delegue",
    "created_at": "2026-10-22T10:00:00Z"
  }
]
```

**Requête : `POST /users/import`**
```json
{
  "users": [
    { "username": "user1", "password": "pwd", "role": "eleve" },
    { "username": "user2", "password": "pwd", "role": "eleve" }
  ]
}
```
**Réponse : `200 OK`**
```json
{
  "message": "Importation terminée. 2 utilisateurs importés avec succès."
}
```

**Requête : `PUT /users/:id`** (username et password optionnels)
```json
{
  "username": "nouveau_nom",
  "password": "nouveau_mdp"
}
```
**Réponse : `200 OK`**
```json
{
  "id": 2,
  "username": "nouveau_nom",
  "role": "eleve"
}
```
> Accès : le délégué peut modifier tous les comptes ; l'élève uniquement le sien (`403` sinon).

**Réponse : `DELETE /users/:id` (`200 OK`)**
```json
{
  "message": "Utilisateur supprimé avec succès."
}
```
> Les présences liées à l'utilisateur sont également supprimées. Un utilisateur ayant créé des séances (FK `created_by`) ne peut pas être supprimé (`400`).

### 2.3 Gestion des Séances (Sessions)
| Endpoint | Méthode | Accès | Description |
| :--- | :--- | :--- | :--- |
| `/sessions` | `POST` | Délégué | Création d'une séance de présence |
| `/sessions/:id/toggle` | `PUT` | Délégué | Activation ou désactivation d'une séance |
| `/sessions/active` | `GET` | Public | Récupération de la séance actuellement active |

**Requête : `POST /sessions`**
```json
{
  "date": "2026-10-22",
  "cours_name": "Algorithmique Avancée"
}
```
**Réponse : `201 Created`**
```json
{
  "id": 10,
  "date": "2026-10-22",
  "cours_name": "Algorithmique Avancée",
  "is_active": 0,
  "created_by": 1
}
```

**Réponse : `PUT /sessions/10/toggle` (`200 OK`)**
```json
{
  "id": 10,
  "is_active": true
}
```

**Réponse : `GET /sessions/active` (`200 OK`)**
```json
{
  "id": 10,
  "date": "2026-10-22",
  "cours_name": "Algorithmique Avancée",
  "is_active": 1,
  "created_by": 1
}
```

### 2.4 Gestion des Présences
| Endpoint | Méthode | Accès | Description |
| :--- | :--- | :--- | :--- |
| `/presences/confirm` | `POST` | Authentifié | Confirmation de présence pour la séance active |
| `/sessions/:id/presences` | `GET` | Délégué | Liste des présences pour une séance spécifique |
| `/sessions/:id/presences/:userId` | `DELETE` | Délégué | Retrait d'une présence confirmée (anti-fraude) |
| `/presences/my-history` | `GET` | Authentifié | Historique des présences de l'utilisateur connecté |

**Réponse : `POST /presences/confirm` (`201 Created`)**
```json
{
  "message": "Présence confirmée avec succès.",
  "presence": {
    "id": 101,
    "session_id": 10,
    "user_id": 2
  }
}
```

**Réponse : `GET /sessions/10/presences` (`200 OK`)**
```json
[
  {
    "id": 2,
    "username": "élève1",
    "confirmation_time": "2026-10-22T14:05:12Z"
  }
]
```

**Réponse : `GET /presences/my-history` (`200 OK`)**
```json
[
  {
    "id": 10,
    "date": "2026-10-22",
    "cours_name": "Algorithmique Avancée",
    "confirmation_time": "2026-10-22T14:05:12Z"
  }
]
```

**Réponse : `DELETE /sessions/10/presences/2` (`200 OK`)**
```json
{
  "message": "Présence retirée avec succès."
}
```
> Route réservée au délégué (`401` sans jeton, `403` pour un élève). Erreurs : `400` identifiants invalides, `404` séance ou présence introuvable. La présence retirée disparaît de la liste des présents, de l'historique de l'élève et des exports PDF. L'élève peut de nouveau confirmer tant que la séance est active.

### 2.5 Exportation de Données
| Endpoint | Méthode | Accès | Description |
| :--- | :--- | :--- | :--- |
| `/sessions/:id/export` | `GET` | Délégué | Génération d'un rapport PDF des présences |

**Réponse : `GET /sessions/10/export`**
- **Type :** `application/pdf`
- **Corps :** Flux binaire du document PDF.

---

## 3. Modèles de Données

### User
| Champ | Type | Description |
| :--- | :--- | :--- |
| `id` | Integer | Identifiant unique |
| `username` | String | Nom d'utilisateur unique |
| `role` | String | Rôle utilisateur (`delegue` \| `eleve`) |
| `created_at` | DateTime | Date de création du compte |

### Session
| Champ | Type | Description |
| :--- | :--- | :--- |
| `id` | Integer | Identifiant unique |
| `date` | String | Date de la séance (YYYY-MM-DD) |
| `cours_name` | String | Nom du cours |
| `is_active` | Integer | État d'activation (0 = Inactif, 1 = Actif) |
| `created_by` | Integer | ID du délégué ayant créé la séance |

### Presence
| Champ | Type | Description |
| :--- | :--- | :--- |
| `id` | Integer | Identifiant unique |
| `session_id` | Integer | Référence à la séance |
| `user_id` | Integer | Référence à l'utilisateur |
| `confirmation_time` | DateTime | Horodatage de la confirmation |

---

## 4. Gestion des Erreurs

Toutes les erreurs sont retournées sous forme d'objet JSON unique.

**Format de réponse d'erreur :**
```json
{
  "error": "Message descriptif de l'erreur"
}
```

### Table des Codes HTTP
| Code | Signification | Cause commune |
| :--- | :--- | :--- |
| `200` | OK | Requête traitée avec succès |
| `201` | Created | Ressource créée avec succès |
| `400` | Bad Request | Paramètres manquants, format invalide ou erreur métier (ex: présence déjà confirmée) |
| `401` | Unauthorized | Jeton JWT manquant, expiré ou identifiants erronés |
| `403` | Forbidden | Rôle requis manquant (ex: élève tentant d'accéder à l'import utilisateur) |
| `404` | Not Found | Ressource (utilisateur, session) inexistante |
| `500` | Internal Error | Erreur non gérée du serveur |
