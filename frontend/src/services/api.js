import axios from 'axios';
import { API_BASE_URL } from '../config/api';

/**
 * Client API robuste pour centraliser les appels vers le backend.
 * Gère l'injection automatique du token JWT et la gestion globale des erreurs 401.
 * L'URL du backend est résolue dans src/config/api.js (localhost en local,
 * configuration runtime ou détection automatique sur le réseau).
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Intercepteur de requête : ajoute le token JWT au header Authorization.
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('[API] Token injecté dans la requête');
    } else {
      console.log('[API] Aucun token trouvé pour cette requête');
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Intercepteur de réponse : gère globalement les erreurs d'authentification (401).
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('[API] Session expirée ou non valide (401). Redirection vers login...');

      // Nettoyage local pour éviter les boucles infinies
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      // Redirection forcée vers la page de connexion
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
