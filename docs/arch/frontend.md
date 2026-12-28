# Architecture Frontend - React & Tailwind CSS

## 1. Structure du Projet (/frontend)
- `/frontend/src/components`: Composants UI réutilisables, organisés par espace (`layout`, `delegue`, `eleve`, `routing`, `ui`). Un composant par fichier.
- `/frontend/src/hooks`: Custom Hooks pour la logique métier (Séparation UI/Logique), organisés par espace (`delegue`, `eleve`) et hooks transverses (`useAuth`, `useLoginForm`, `useDashboardShell`, gestion des séances/utilisateurs).
- `/frontend/src/pages`: Pages dédiées par espace (`delegue/`, `eleve/`) et page `Login`.
- `/frontend/src/services`: Appels API vers le backend.
- `/frontend/src/context`: Gestion de l'état global d'authentification (`AuthProvider`, `updateCurrentUser`).
- `/frontend/src/utils`: Utilitaires purs (rôles, présences, dates, pagination, erreurs API, import utilisateurs).

## 2. Organisation UI (Routes et Pages)

### Routage (`src/App.jsx`)
- `/` et `*` $\rightarrow$ `HomeRedirect` (accueil selon le rôle, sinon `/login`).
- `/login` : si déjà connecté, redirection vers l'espace personnel.
- Routes protégées par `ProtectedRoute` (vérification du rôle, redirection vers l'espace personnel en cas de rôle incorrect).
- Anciennes URL `/dashboard-delegue` et `/dashboard-eleve` redirigées vers les nouvelles routes.

### Interface Délégué (`DelegueLayout`, menu latéral)
- `/delegue/seances` : liste des séances, modale « Nouvelle séance » puis redirection vers la fiche créée.
- `/delegue/seances/:sessionId` : fiche séance $\rightarrow$ Ouvrir/Fermer, présents rafraîchis automatiquement (polling 5 s, suspendu si l'onglet est masqué), retrait d'une présence confirmée via modale de confirmation (anti-fraude), export PDF unique, suppression via modale dédiée.
- `/delegue/utilisateurs` : tableau (recherche, pagination), ajout et import CSV/JSON via deux modales séparées, modification, suppression avec confirmation.

### Interface Élève (`EleveLayout`, menu de navigation)
- `/eleve/presence` : séance active (polling 15 s), confirmation unique, statut « déjà confirmé » persistant au rechargement (dérivé de l'historique et resynchronisé par le polling).
- `/eleve/historique` : historique personnel des présences.
- `/eleve/compte` : modification de l'identifiant et du mot de passe.

### Page Connexion
- Formulaire simple $\rightarrow$ `useLoginForm` $\rightarrow$ redirection selon le rôle.

### Navigation mobile
- Le menu latéral est remplacé par un tiroir accessible via un bouton menu.

## 3. Logique de Séparation
Exemple de flux pour la confirmation de présence :
- **Composant UI** (`PresenceStatusCard`, `PresencePage`) : bouton « Confirmer ma présence » $\rightarrow$ `useStudentPresence()`.
- **Custom Hook (`useStudentPresence`)** : gère les appels API, les états `checking`/`confirming`/`feedback`/`error`, la mise à jour optimiste et la resynchronisation silencieuse de l'historique.
- **Service API** : effectue la requête `POST /api/presences/confirm` via `presenceService`.

Les composants de production n'appellent jamais `api` ou un service directement : toute logique métier et tout accès réseau passent par un hook.

### Tests frontend
- `pnpm --filter frontend test:unit` : tests Node des utilitaires (`tests/unit/`).
- `pnpm --filter frontend test:hooks` : tests des hooks React dans Chrome headless avec adaptateur Axios simulé (`tests/hooks/`).
- `pnpm --filter frontend test:e2e` : parcours complet front + back + SQLite isolée (`tests/e2e/`).

## 4. Communication Frontend / Backend (URL de l'API)

Tous les appels passent par l'instance Axios unique de `src/services/api.js`.
Son `baseURL` est résolu par `src/config/api.js` dans cet ordre de priorité :

1. **Runtime — modifiable sans rebuild** : `public/config.js`
   ```js
   window.__APP_CONFIG__ = { API_URL: 'http://192.168.1.50:3000' };
   ```
   Une valeur vide (`''`) active la détection automatique.
2. **Build — `VITE_API_URL`** : variable lue par Vite (voir `.env.example`).
3. **Détection automatique** :
   - accès via `localhost` / `127.0.0.1` → `http://localhost:3000`
   - accès via l'IP du réseau (ex. `http://192.168.1.50`) → `http://192.168.1.50:3000`

Ainsi aucune IP n'est codée en dur : en local le frontend utilise `localhost`,
et sur un réseau il cible automatiquement la même machine que celle qui sert
l'application. Pour un réseau particulier (port différent, reverse proxy,
HTTPS), il suffit de renseigner `API_URL` dans `public/config.js` ou
`VITE_API_URL` au build.

Le préfixe `/api` (sous lequel toutes les routes backend sont montées) est
ajouté automatiquement à l'URL résolue. Une valeur contenant déjà `/api`
est acceptée sans créer de doublon.

En Docker, `docker-compose.yml` monte `frontend/public/config.js` dans Nginx :
il est donc possible de changer l'URL de l'API sur le serveur de déploiement
sans reconstruire l'image.
