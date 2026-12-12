# Architecture Globale du Projet

## 1. Vue d'Ensemble du Flux de Donnees
Le systeme suit un flux unidirectionnel et modulaire :

Utilisateur $\rightarrow$ Interface React $\rightarrow$ Custom Hook $\rightarrow$ API Express $\rightarrow$ Service Backend $\rightarrow$ SQLite $\rightarrow$ Retour inverse.

## 2. Arborescence Complete du Projet
```
/
├── DOCS.md                 # Cahier des charges (Source de verite)
├── CLAUDE.md              # Guide operationnel pour l'IA
├── PROGRESS.md            # Journal de bord et suivi de progression
├── /docs/
│   └── /arch/             # Plans techniques
│       ├── global.md      # Ce fichier (Vue d'ensemble)
│       ├── frontend.md    # Architecture React/Tailwind
│       ├── backend.md    # Architecture Node/Express
│       └── database.md   # Schema SQLite
├── /.claude/              # Intelligence du systeme
│   ├── /agents/           # Prompts systeme des experts
│   ├── /rules/            # Normes de codage et securite
│   └── /skills/           # Procedures de travail
├── /frontend/             # Code source Frontend (React, Tailwind)
│   └── /src/              # Hooks, Components, Pages, Services
└── /backend/              # Code source Backend (Node, Express)
    └── /src/              # Routes, Controllers, Services, Config
```

## 3. Matrice des Responsabilites

| Fonctionnalite | Agent Responsable | Doc Reference |
| :--- | :--- | :--- |
| Gestion Utilisateurs | Backend / Donnees | `backend.md` / `database.md` |
| Interface Connexion | Frontend | `frontend.md` |
| Confirmation Presence | Frontend / Backend | `frontend.md` / `backend.md` |
| Generation PDF | Donnees | `database.md` |
| Qualite et Securite | Auditeur / Tests & Ops | `rules/security.md` |
| Orchestration | Coordinateur | `CLAUDE.md` |

## 4. Cycle de Vie d'une Action (Ex: Confirmation de Presence)
1. **Action** : L'eleve clique sur "Confirmer".
2. **UI** : Le composant React appelle le hook `usePresence`.
3. **Logique Front** : Le hook `usePresence` envoie une requete `POST /api/presences/confirm` via le service API.
4. **Reception** : Le backend reçoit la requete $\rightarrow$ Middleware d'Auth $\rightarrow$ Controller Presence.
5. **Traitement** : Le Controller appelle le `PresenceService` qui verifie l'unicite dans la DB SQLite.
6. **Persistance** : La presence est enregistree.
7. **Retour** : Le serveur renvoie un succès $\rightarrow$ Le hook met a jour l'UI $\rightarrow$ L'eleve voit la confirmation.
