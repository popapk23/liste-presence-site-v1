import api from './api';

/**
 * Service de gestion de l'authentification.
 */
export const authService = {
  /**
   * Connecte un utilisateur avec ses identifiants.
   * @param {Object} credentials - { username, password }
   * @returns {Promise} La réponse contenant le token et les infos utilisateur.
   */
  async login(credentials) {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  /**
   * Déconnecte l'utilisateur en supprimant le token.
   */
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
};
