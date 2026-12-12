/**
 * Configuration runtime du frontend.
 *
 * Ce fichier est copié tel quel dans le build (dossier /dist) et peut être
 * modifié APRÈS le déploiement, directement sur le serveur ou dans le
 * conteneur, SANS recompiler l'application.
 *
 * API_URL :
 *   - vide              → détection automatique (localhost ou IP du serveur)
 *   - 'http://...:3000' → racine du backend (le préfixe /api est ajouté seul)
 *   - '/api'            → chemin relatif (si un reverse proxy Nginx expose l'API)
 *
 * Exemple pour un déploiement sur un réseau donné :
 *   window.__APP_CONFIG__ = { API_URL: 'http://192.168.1.50:3000' };
 */
window.__APP_CONFIG__ = {
  API_URL: '',
};
