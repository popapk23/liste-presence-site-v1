# Architecture Frontend - React & Tailwind CSS

## 1. Structure du Projet (/frontend)
- `/frontend/src/components`: Composants UI atomiques et réutilisables.
- `/frontend/src/hooks`: Custom Hooks pour la logique métier (Séparation UI/Logique).
- `/frontend/src/pages`: Pages principales (Login, DashboardDélégué, DashboardÉlève).
- `/frontend/src/services`: Appels API vers le backend.
- `/frontend/src/context`: Gestion de l'état global (Auth, Session).

## 2. Organisation UI (Pages)

### Page Connexion
- Formulaire simple $\rightarrow$ Redirection selon le rôle.

### Interface Délégué
- Liste des séances $\rightarrow$ Bouton "Nouvelle Séance".
- Vue détaillée d'une séance $\rightarrow$ Bouton "Ouvrir/Fermer" $\rightarrow$ Liste des présents en temps réel.
- Bouton "Exporter PDF".

### Interface Élève
- État de la session active $\rightarrow$ Bouton "Confirmer ma présence".
- Historique personnel des présences.

## 3. Logique de Séparation
Exemple de flux pour la confirmation de présence :
- **Composant UI** : Bouton "Confirmer" $\rightarrow$ appelle `usePresence()`.
- **Custom Hook (`usePresence`)** : Gère l'appel API $\rightarrow$ Gère le state `loading` $\rightarrow$ Gère le message de succès/erreur.
- **Service API** : Effectue la requête `POST /api/presences/confirm`.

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
