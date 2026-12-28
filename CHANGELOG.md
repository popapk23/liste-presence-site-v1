# Journal des modifications

Toutes les évolutions notables de ce projet sont consignées dans ce fichier.

Le format s'inspire de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et respecte le [versionnage sémantique](https://semver.org/lang/fr/).

> Correspondance des tags Git : la version **1.0.0** correspond au tag `v1.0` et la version **1.0.1** correspond au tag `v1.1`.

## [1.0.1] - 2026-12-28

Version de refactorisation du frontend et d'amélioration de la gestion des présences.

### Ajouté

- **Backend — retrait d'une présence (anti-fraude)** : nouvel endpoint `DELETE /api/sessions/:id/presences/:userId`, réservé aux délégués, avec validation des identifiants (`400`), gestion des droits (`401`/`403`) et des ressources introuvables (`404`). La présence retirée disparaît de la liste des présents, de l'historique de l'élève et des exports PDF ; l'élève peut de nouveau confirmer tant que la séance est active.
- **Tests backend** : test unitaire du retrait de présence et scénario E2E du parcours utilisateur mis à jour.
- **Espace délégué — séances** :
  - page dédiée `/delegue/seances` listant les séances avec modale de création ;
  - fiche séance `/delegue/seances/:sessionId` regroupant ouverture/fermeture, liste des présents rafraîchie automatiquement (polling 5 s, suspendu lorsque l'onglet est masqué), retrait d'une présence via modale de confirmation, export PDF et suppression de la séance via modale dédiée.
- **Espace délégué — utilisateurs** : page `/delegue/utilisateurs` avec recherche, pagination, création, import massif CSV/JSON, modification et suppression via des modales séparées.
- **Espace élève** :
  - page `/eleve/presence` avec séance active rafraîchie automatiquement (polling 15 s), confirmation unique et statut « déjà confirmé » persistant après rechargement, resynchronisé par le polling ;
  - page `/eleve/historique` dédiée à l'historique personnel ;
  - page `/eleve/compte` pour modifier l'identifiant et le mot de passe.
- **Navigation et sécurité** :
  - routes protégées par rôle (`ProtectedRoute`) et redirection d'accueil selon le rôle (`HomeRedirect`) ;
  - redirection des anciennes URL `/dashboard-delegue` et `/dashboard-eleve` vers les nouvelles routes ;
  - `AuthProvider` et contexte d'authentification avec mise à jour du profil courant ;
  - layouts responsive (`DelegueLayout`, `EleveLayout`, menu latéral et tiroir mobile).
- **Qualité frontend** :
  - utilitaires purs pour les rôles, présences, dates, pagination, erreurs API et import utilisateurs ;
  - tests unitaires des utilitaires, tests des hooks React dans Chrome headless et harnais E2E complet front + back + SQLite isolée ;
  - documentation d'architecture frontend et API mises à jour.

### Modifié

- Restructuration complète du frontend : pages, composants, hooks et services organisés par espace (`delegue`, `eleve`, `layout`, `routing`, `ui`), avec séparation stricte UI / logique métier.
- Découpage des composants monolithiques (`SessionManager`, `UserForm`, `UserTable`, `PresenceList`, dashboards) en composants et hooks dédiés.
- Amélioration de la gestion des erreurs API et de l'expérience utilisateur (statuts, confirmations, états de chargement, formatage des dates en français).

## [1.0.0] - 2026-12-28

Première version publiée de l'application de gestion des présences étudiantes.

### Ajouté

- **Authentification** : connexion par identifiant et mot de passe, jetons JWT (validité 24 h), mots de passe hachés et contrôle d'accès par rôle (`delegue` / `eleve`).
- **Gestion des utilisateurs (délégué)** : création individuelle, liste, import massif JSON, modification de l'identifiant et/ou du mot de passe, suppression d'un compte et de ses présences associées (protection des utilisateurs ayant créé des séances).
- **Gestion des séances (délégué)** :
  - création d'une séance (date et nom du cours) ;
  - ouverture et fermeture des confirmations ;
  - consultation de la séance active et de la liste des séances ;
  - suivi des présences confirmées par séance ;
  - export PDF de la liste de présence ;
  - suppression d'une séance et de toutes ses présences associées dans une transaction SQLite, avec confirmation dans l'interface.
- **Espace élève** :
  - confirmation de présence pour la séance active ;
  - prévention des doublons de présence (contrainte d'unicité séance/utilisateur) ;
  - consultation de l'historique personnel des présences ;
  - modification de son propre identifiant et de son mot de passe.
- **Infrastructure et déploiement** :
  - backend Node.js / Express avec SQLite (`better-sqlite3`) ;
  - frontend React / Tailwind CSS / Vite ;
  - conteneurisation avec Docker et Docker Compose ;
  - serveur DNS local autonome pour l'accès via `presence.lan` sans adresse IP ;
  - documentation technique (`docs/arch/`, `docs/backend_api.md`, `DOCS.md`, `CLAUDE.md`).
- **Tests** : tests unitaires et tests E2E backend (PDF, présences, utilisateurs, parcours utilisateur).

### Notes

- Cette version regroupe le commit initial `ebec9ae` et le commit `f4f5103` (export PDF et suppression de séances côté interface).
