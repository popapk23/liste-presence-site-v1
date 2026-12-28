# Version 1.0.0 — Première version

Première publication de l'application locale de gestion des présences étudiantes.

## Fonctionnalités

### Authentification et sécurité
- Connexion par identifiant et mot de passe avec jetons JWT (validité 24 h).
- Mots de passe hachés.
- Séparation stricte des droits entre délégué et élève.

### Espace délégué
- **Gestion des utilisateurs** : création individuelle, liste, import massif JSON, modification de l'identifiant et/ou du mot de passe, suppression d'un compte et de ses présences associées.
- **Gestion des séances** : création, ouverture/fermeture des confirmations, consultation de la séance active et de la liste des séances.
- **Suivi des présences** : visualisation des étudiants ayant confirmé leur présence.
- **Export PDF** : génération et téléchargement de la liste de présence d'une séance.
- **Suppression de séance** : suppression de la séance et de toutes les présences associées (transaction SQLite), avec confirmation dans l'interface.

### Espace élève
- Confirmation de présence pour la séance active, avec prévention des confirmations multiples.
- Consultation de l'historique personnel des présences.
- Modification de son identifiant et de son mot de passe.

### Infrastructure
- Backend Node.js / Express avec base SQLite (`better-sqlite3`).
- Frontend React / Tailwind CSS / Vite.
- Déploiement Docker et Docker Compose.
- Serveur DNS local pour accéder au site via `presence.lan` sur le réseau Wi-Fi local, sans dépendance à Internet.

## Qualité

- Tests unitaires et tests E2E du backend.
- Documentation technique et guide opérationnel fournis.

## Compatibilité

Première version : aucune migration ni changement incompatible à signaler.

---
*Commit de référence : `f4f5103` (tag Git `v1.0`).*
