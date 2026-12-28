import api from './api';

/**
 * Service de gestion des utilisateurs.
 * Endpoints alignés avec le backend :
 *  - POST   /api/users        { username, password, role } (délégué)
 *  - GET    /api/users        (délégué)
 *  - POST   /api/users/import { users: [...] } (délégué)
 *  - PUT    /api/users/:id    { username?, password? } (délégué ou propriétaire)
 *  - DELETE /api/users/:id    (délégué)
 */
export const userService = {
  /**
   * Crée un nouvel utilisateur.
   * @param {Object} userData - { username, password, role }
   */
  async create(userData) {
    const response = await api.post('/users', userData);
    return response.data;
  },

  /**
   * Récupère la liste des utilisateurs.
   * @returns {Promise<Array>} [{ id, username, role, created_at }]
   */
  async list() {
    const response = await api.get('/users');
    return response.data;
  },

  /**
   * Importe plusieurs utilisateurs en une seule requête.
   * @param {{users: Array<{username: string, password: string, role: string}>}} payload
   * @returns {Promise<{message: string}>}
   */
  async importMany(payload) {
    const response = await api.post('/users/import', payload);
    return response.data;
  },

  /**
   * Modifie un utilisateur (username et/ou password optionnels).
   * Le délégué peut modifier tout le monde ; l'élève uniquement son propre compte.
   * @param {string|number} id - ID de l'utilisateur.
   * @param {Object} userData - { username?, password? }
   * @returns {Promise<Object>} L'utilisateur mis à jour { id, username, role }
   */
  async update(id, userData) {
    const response = await api.put(`/users/${id}`, userData);
    return response.data;
  },

  /**
   * Supprime un utilisateur (réservé au délégué).
   * Les présences liées à l'utilisateur sont également supprimées côté backend.
   * @param {string|number} id - ID de l'utilisateur.
   * @returns {Promise<Object>} { message: '...' }
   */
  async delete(id) {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },
};
