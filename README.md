# Liste de Présence — Gestion des présences étudiantes

Application web locale de gestion des présences lors de séances de cours. Elle fonctionne sur un réseau Wi-Fi / LAN sans dépendance à Internet : le délégué gère les comptes et les séances, les élèves confirment leur présence et consultent leur historique, et le délégué peut exporter les listes de présence en PDF.

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Stack technique](#stack-technique)
- [Architecture](#architecture)
- [Arborescence du projet](#arborescence-du-projet)
- [Prérequis](#prérequis)
- [Installation et lancement](#installation-et-lancement)
- [Créer le premier compte délégué](#créer-le-premier-compte-délégué)
- [Déploiement avec Docker](#déploiement-avec-docker)
- [Accès par nom de domaine local (DNS)](#accès-par-nom-de-domaine-local-dns)
- [API Backend](#api-backend)
- [Base de données](#base-de-données)
- [Tests](#tests)
- [Sécurité](#sécurité)
<<<<<<< HEAD
=======
- [Journalisation (logs)](#journalisation-logs)
>>>>>>> 181891e (ajout du journal logs)
- [Documentation](#documentation)
- [Versions et releases](#versions-et-releases)

## Fonctionnalités

### Authentification et rôles
- Connexion par identifiant et mot de passe.
- Jetons JWT (validité 24 h) et mots de passe hachés avec bcrypt.
- Deux rôles distincts : **délégué** et **élève**, avec routes et permissions dédiées.
- Routes protégées côté frontend et redirection automatique vers l'espace correspondant au rôle.

### Espace délégué
- **Utilisateurs** : création individuelle, liste avec recherche et pagination, import massif CSV ou JSON, modification de l'identifiant et/ou du mot de passe, suppression d'un compte et de ses présences.
- **Séances** : création, ouverture/fermeture des confirmations, liste des séances et fiche détaillée par séance.
- **Suivi en direct** : liste des élèves présents rafraîchie automatiquement toutes les 5 secondes (suspendue lorsque l'onglet est masqué).
- **Anti-fraude** : retrait d'une présence confirmée avec confirmation, l'élève pouvant de nouveau confirmer tant que la séance est active.
- **Export PDF** : génération et téléchargement de la liste de présence d'une séance.
- **Suppression de séance** : suppression de la séance et de toutes ses présences associées (transaction SQLite).

### Espace élève
- **Présence** : confirmation de la séance active, rafraîchie automatiquement toutes les 15 secondes, avec prévention des doublons et statut « déjà confirmé » persistant après rechargement.
- **Historique** : consultation de ses propres présences.
- **Compte** : modification de son identifiant et de son mot de passe.

### Infrastructure
- Fonctionnement 100 % local sur réseau Wi-Fi / LAN.
- Conteneurisation Docker et Docker Compose.
- Serveur DNS local autonome pour accéder au site via `presence.lan` sans saisir d'adresse IP.

## Stack technique

| Couche | Technologies |
| :--- | :--- |
| Frontend | React 19, React Router 7, Tailwind CSS 3, Vite 8, Axios |
| Backend | Node.js 20, Express 5, better-sqlite3, bcryptjs, jsonwebtoken, PDFKit |
| Base de données | SQLite |
| Tests | Jest + Supertest (backend), Node Test, tests de hooks React et harnais E2E (frontend) |
| Infrastructure | Docker, Docker Compose, Nginx, serveur DNS Node.js autonome |
| Gestion de paquets | pnpm (workspace) |

## Architecture

Le projet suit un flux unidirectionnel et modulaire :

```text
Utilisateur
    │
    ▼
Interface React (pages / composants)
    │
    ▼
Custom Hooks (logique métier et états)
    │
    ▼
Services API (Axios)
    │
    ▼
API Express (routes → middlewares → contrôleurs)
    │
    ▼
Services métier
    │
    ▼
SQLite (better-sqlite3)
```

Principes clés :
- Séparation stricte UI / logique métier : les composants n'appellent jamais l'API directement.
- Un composant par fichier, hooks et utilitaires organisés par espace fonctionnel.
- Backend organisé en `routes`, `controllers`, `services`, `middlewares` et `config`.
- Logique DNS totalement séparée du backend applicatif (dossier `dns/`).

## Arborescence du projet

```text
.
├── backend/                  # API Node.js / Express
│   ├── src/
│   │   ├── config/           # Configuration SQLite
│   │   ├── controllers/      # Contrôleurs HTTP
│   │   ├── middlewares/      # Authentification JWT et contrôle de rôle
│   │   ├── routes/           # Endpoints API
│   │   └── services/         # Logique métier (utilisateurs, séances, présences, PDF)
│   └── tests/                # Tests unitaires et E2E backend
├── frontend/                 # Application React / Vite / Tailwind
│   ├── public/config.js      # Configuration runtime de l'URL de l'API
│   ├── src/
│   │   ├── components/       # Composants par espace (layout, delegue, eleve, routing, ui)
│   │   ├── context/          # Contexte d'authentification
│   │   ├── hooks/            # Logique métier et accès API
│   │   ├── pages/            # Pages délégué et élève
│   │   ├── services/         # Clients API
│   │   └── utils/            # Utilitaires purs
│   └── tests/                # Tests unitaires, hooks et E2E frontend
├── dns/                      # Serveur DNS local autonome (presence.lan)
├── docs/                     # Documentation technique et API
├── CHANGELOG.md              # Journal des modifications
├── RELEASE_v1.0.0.md         # Notes de release 1.0.0
├── RELEASE_v1.0.1.md         # Notes de release 1.0.1
├── docker-compose.yml        # Déploiement backend + frontend
└── DOCS.md                   # Cahier des charges
```

## Prérequis

- **Node.js** 20 ou supérieur
- **pnpm** (gestionnaire de paquets utilisé par le workspace)
- **Docker** et **Docker Compose** (optionnel, pour le déploiement)
- Un navigateur moderne (Chrome recommandé pour les tests frontend)

## Installation et lancement

### 1. Cloner le dépôt et installer les dépendances

```bash
git clone https://github.com/popapk23/liste-presence-site-v1.git
cd liste-presence-site-v1
pnpm install
```

### 2. Configurer le backend

Créer le fichier `backend/.env` :

```env
PORT=3000
JWT_SECRET=remplacer-par-une-cle-secrete-longue-et-aleatoire
DATABASE_PATH=./database.sqlite
```

> En l'absence de `JWT_SECRET`, une clé par défaut est utilisée : à ne pas conserver en production.

### 3. Configurer le frontend

Par défaut, le frontend détecte automatiquement l'URL de l'API :
- en local (`localhost`) : `http://localhost:3000/api` ;
- sur le réseau : `http://<hôte>:3000/api`.

Pour forcer une URL, deux possibilités :

- **À l'exécution** (sans reconstruire) : modifier `frontend/public/config.js` :

```js
window.__APP_CONFIG__ = {
  API_URL: 'http://192.168.1.50:3000',
};
```

- **Au build** : définir `VITE_API_URL` dans `frontend/.env` (voir `frontend/.env.example`).

### 4. Lancer le backend

```bash
pnpm --filter backend dev
# ou en production
pnpm --filter backend start
```

Le backend écoute sur `http://localhost:3000` (health check : `GET /api/health`).

### 5. Lancer le frontend

```bash
pnpm --filter frontend dev
```

L'application est accessible sur `http://localhost:5173`.

## Créer le premier compte délégué

Il n'existe pas d'inscription publique : le premier compte délégué doit être inséré dans la base SQLite. Depuis le dossier `backend` :

```bash
node -e "const Database=require('better-sqlite3');const bcrypt=require('bcryptjs');const db=new Database(process.env.DATABASE_PATH||'./database.sqlite');db.prepare('INSERT INTO users (username,password_hash,role) VALUES (?,?,?)').run('delegue',bcrypt.hashSync('changez-moi',10),'delegue');console.log('Compte délégué créé');"
```

Remplacez `delegue` et `changez-moi` par l'identifiant et le mot de passe souhaités, puis connectez-vous sur `/login`. Le délégué peut ensuite créer ou importer les comptes élèves depuis l'interface.

## Déploiement avec Docker

Le fichier `docker-compose.yml` orchestre :
- le **backend** sur le port `3000`, avec la base SQLite persistée dans `./backend/data` ;
- le **frontend** servi par Nginx sur le port `80`, avec `frontend/public/config.js` monté en lecture seule pour ajuster l'URL de l'API sans reconstruire l'image.

```bash
docker compose up -d --build
```

Accès :
- Frontend : `http://localhost` (ou `http://<ip-du-serveur>`)
- Backend : `http://localhost:3000/api/health`

Pour modifier l'URL de l'API en conteneur, éditez `frontend/public/config.js` puis redémarrez le service frontend (aucun rebuild nécessaire).

## Accès par nom de domaine local (DNS)

Le dossier `dns/` contient un serveur DNS autonome, sans dépendance externe, qui associe `presence.lan` (et ses sous-domaines) à l'adresse IPv4 du serveur et relaie les autres requêtes vers les DNS du système.

```bash
pnpm dns
# ou
node dns/server.js
```

Sous Windows, des scripts sont fournis dans `dns/` :
- `demarrer-dns.bat` : démarre le serveur DNS ;
- `arreter-dns.bat` : arrête le serveur DNS du projet ;
- `demarrer-tout.bat` : lance DNS + backend + frontend ;
- `infos-reseau.bat` : affiche IP, MAC et passerelle.

Une fois le DNS configuré sur les appareils du réseau :
- Docker (port 80) : `http://presence.lan`
- Développement Vite : `http://presence.lan:5173`
- API : `http://presence.lan:3000/api/health`

La configuration complète (box, appareils, pare-feu, dépannage) est décrite dans [`dns/README.md`](dns/README.md).

## API Backend

URL de base : `http://localhost:3000/api`. Les routes protégées attendent l'en-tête `Authorization: Bearer <token>`.

| Méthode | Endpoint | Accès | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Vérification de santé du serveur |
| `POST` | `/auth/login` | Public | Authentification et obtention du jeton JWT |
| `GET` | `/users` | Délégué | Liste des utilisateurs |
| `POST` | `/users` | Délégué | Création d'un utilisateur |
| `POST` | `/users/import` | Délégué | Import massif d'utilisateurs |
| `PUT` | `/users/:id` | Délégué ou propriétaire | Modification de l'identifiant et/ou du mot de passe |
| `DELETE` | `/users/:id` | Délégué | Suppression d'un utilisateur et de ses présences |
| `GET` | `/sessions` | Délégué | Liste de toutes les séances |
| `POST` | `/sessions` | Délégué | Création d'une séance |
| `PUT` | `/sessions/:id/toggle` | Délégué | Ouverture / fermeture d'une séance |
| `DELETE` | `/sessions/:id` | Délégué | Suppression d'une séance et de ses présences |
| `GET` | `/sessions/active` | Public | Séance actuellement active |
| `GET` | `/sessions/:id/presences` | Public | Liste des présences d'une séance |
| `DELETE` | `/sessions/:id/presences/:userId` | Délégué | Retrait d'une présence confirmée (anti-fraude) |
| `POST` | `/presences/confirm` | Authentifié | Confirmation de présence à la séance active |
| `GET` | `/presences/my-history` | Authentifié | Historique des présences de l'utilisateur connecté |
| `GET` | `/sessions/:id/export` | Délégué | Export PDF de la liste de présence |

La référence détaillée (corps de requêtes, réponses, codes d'erreur) se trouve dans [`docs/backend_api.md`](docs/backend_api.md).

## Base de données

SQLite via `better-sqlite3`, avec trois tables créées automatiquement au démarrage :

- **`users`** : `id`, `username` (unique), `password_hash`, `role` (`delegue` ou `eleve`), `created_at`.
- **`sessions`** : `id`, `date`, `cours_name`, `is_active`, `created_by` (référence `users.id`).
- **`presences`** : `id`, `session_id`, `user_id`, `confirmation_time`, avec contrainte d'unicité `UNIQUE(session_id, user_id)` pour empêcher les doublons.

Par défaut, le fichier de base est `backend/database.sqlite` (chemin surchargeable par `DATABASE_PATH`). En Docker, il est stocké dans le volume `./backend/data`.

## Tests

### Backend

```bash
cd backend
pnpm test
```

Tests unitaires et E2E (Jest + Supertest) couvrant les services utilisateurs, présences, PDF et le parcours utilisateur.

### Frontend

```bash
cd frontend
pnpm test:unit    # utilitaires purs (Node Test)
pnpm test:hooks   # hooks React dans Chrome headless
pnpm test:e2e     # parcours complet front + back + SQLite isolée
pnpm lint         # analyse statique avec Oxlint
```

Les tests E2E frontend démarrent une base SQLite isolée et un serveur backend dédié ; Chrome doit être disponible sur la machine.

## Sécurité

- Mots de passe hachés avec `bcryptjs` (jamais stockés en clair).
- Authentification par jetons JWT signés, expiration après 24 h.
- Contrôle de rôle côté backend via les middlewares `authMiddleware` et `checkRole`.
- Validation des identifiants et des entrées dans les contrôleurs et services.
- Contrainte d'unicité en base contre les confirmations multiples de présence.
- Serveur DNS limité par défaut aux adresses IP privées (protection contre les résolveurs ouverts).
- Configuration sensible (`.env`, `dns/config.json`, base SQLite) ignorée par Git.

<<<<<<< HEAD
=======
## Journalisation (logs)

Le backend enregistre automatiquement tous les événements du site dans un dossier `logs/` à la racine du projet, avec rotation quotidienne et affichage simultané dans le terminal :

| Fichier | Contenu |
| :--- | :--- |
| `logs/app-AAAA-MM-JJ.log` | Tous les événements : requêtes HTTP, actions métier, avertissements et erreurs |
| `logs/audit-AAAA-MM-JJ.log` | Événements de sécurité et d'audit : connexions réussies/échouées, créations/modifications/suppressions d'utilisateurs, séances, présences, exports PDF, accès refusés |
| `logs/error-AAAA-MM-JJ.log` | Erreurs uniquement (erreurs 5xx, exceptions, erreurs de base de données) |

Les entrées sont au format JSON Lines, par exemple :

```json
{"timestamp":"2026-12-28T20:15:03.512Z","level":"AUDIT","event":"auth_login_success","message":"Connexion réussie pour « delegue »","userId":1,"username":"delegue","role":"delegue","ip":"192.168.1.20"}
```

Chaque requête HTTP est journalisée avec la méthode, l'URL, le code de statut, la durée, l'adresse IP, l'agent utilisateur et l'utilisateur authentifié éventuel. Les champs sensibles (`password`, `token`, `authorization`, etc.) sont automatiquement masqués (`[Masqué]`) et ne sont jamais écrits dans les logs.

Variables d'environnement optionnelles :
- `LOG_DIR` : dossier de destination des logs (par défaut `logs/` à la racine) ;
- `LOG_CONSOLE=false` : désactive l'affichage des logs dans le terminal (les fichiers restent écrits).

En Docker, le dossier `./logs` est monté dans le conteneur backend (`/app/logs`) afin que les journaux soient conservés sur l'hôte. Les fichiers `.log` sont ignorés par Git pour éviter de versionner des données sensibles ; seul le dossier `logs/` est conservé.

>>>>>>> 181891e (ajout du journal logs)
## Documentation

- [`DOCS.md`](DOCS.md) — cahier des charges fonctionnel et technique.
- [`CLAUDE.md`](CLAUDE.md) — guide opérationnel et workflow de développement.
- [`docs/arch/global.md`](docs/arch/global.md) — architecture globale et flux de données.
- [`docs/arch/backend.md`](docs/arch/backend.md) — architecture du backend.
- [`docs/arch/frontend.md`](docs/arch/frontend.md) — architecture du frontend et routes.
- [`docs/arch/database.md`](docs/arch/database.md) — schéma de la base de données.
- [`docs/backend_api.md`](docs/backend_api.md) — spécifications de l'API.
- [`dns/README.md`](dns/README.md) — guide du serveur DNS local.

## Versions et releases

| Version | Tag Git | Contenu principal |
| :--- | :--- | :--- |
| [1.0.1](RELEASE_v1.0.1.md) | `v1.1` | Refactorisation du frontend, pages dédiées, suivi temps réel, retrait de présence anti-fraude, tests frontend |
| [1.0.0](RELEASE_v1.0.0.md) | `v1.0` | Première version : authentification, gestion des utilisateurs et séances, confirmation de présence, export PDF, suppression de séances |

Le détail des changements est disponible dans [`CHANGELOG.md`](CHANGELOG.md).
