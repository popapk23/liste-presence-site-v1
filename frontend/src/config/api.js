/**
 * Résolution de l'URL de base de l'API backend.
 *
 * Ordre de priorité :
 *   1. Configuration runtime (public/config.js) → modifiable après le build,
 *      directement sur le serveur de déploiement, sans recompiler.
 *   2. Variable d'environnement de build (VITE_API_URL) → figée au build.
 *   3. Détection automatique :
 *        - en local (localhost / 127.0.0.1) → http://localhost:3000
 *        - sur le réseau (Wi-Fi / LAN)       → http://<ip-du-serveur>:3000
 *
 * La détection automatique évite de coder une IP en dur : le frontend
 * contacte toujours le backend hébergé sur la même machine que lui.
 *
 * Le préfixe /api est ajouté automatiquement (toutes les routes backend
 * sont montées sous /api). Une URL contenant déjà /api est acceptée.
 */

const DEFAULT_API_PORT = 3000;
const LOCALHOST_API_URL = `http://localhost:${DEFAULT_API_PORT}`;
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

/**
 * Retire les slashs de fin pour éviter les doubles slashs dans les requêtes.
 * @param {string} url
 * @returns {string}
 */
const normalizeBaseUrl = (url) => url.trim().replace(/\/+$/, '');

/**
 * Ajoute le préfixe /api attendu par toutes les routes du backend.
 * Tolère une URL qui contient déjà /api pour éviter un doublon.
 * @param {string} url
 * @returns {string}
 */
const withApiPrefix = (url) => (/\/api$/.test(url) ? url : `${url}/api`);

/**
 * URL définie dans public/config.js (runtime, modifiable sans rebuild).
 * @returns {string|null}
 */
const getRuntimeApiUrl = () => {
  const configured = window.__APP_CONFIG__?.API_URL;
  return typeof configured === 'string' && configured.trim()
    ? normalizeBaseUrl(configured)
    : null;
};

/**
 * URL définie au moment du build via VITE_API_URL.
 * @returns {string|null}
 */
const getBuildApiUrl = () => {
  const configured = import.meta.env.VITE_API_URL;
  return typeof configured === 'string' && configured.trim()
    ? normalizeBaseUrl(configured)
    : null;
};

/**
 * Détection automatique selon l'hôte qui sert l'application.
 * @returns {string}
 */
const getAutoApiUrl = () => {
  if (typeof window === 'undefined') return LOCALHOST_API_URL;

  const { protocol, hostname } = window.location;
  if (LOCAL_HOSTNAMES.has(hostname)) return LOCALHOST_API_URL;

  // Déploiement réseau : le backend écoute sur le même hôte, port 3000.
  return `${protocol}//${hostname}:${DEFAULT_API_PORT}`;
};

export const API_BASE_URL = withApiPrefix(
  getRuntimeApiUrl() || getBuildApiUrl() || getAutoApiUrl()
);

if (import.meta.env.DEV) {
  console.log(`[API] URL de base utilisée : ${API_BASE_URL}`);
}

export default API_BASE_URL;
