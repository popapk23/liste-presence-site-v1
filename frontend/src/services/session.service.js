import api from './api';

/**
 * Service de gestion des sessions de présence.
 * Endpoints alignés avec le backend :
 *  - GET  /api/sessions             (délégué)
 *  - POST /api/sessions             { cours_name, date }
 *  - PUT  /api/sessions/:id/toggle  (bascule automatique, sans corps)
 *  - GET  /api/sessions/active
 *  - DELETE /api/sessions/:id
 */
export const sessionService = {
  /**
   * Récupère toutes les séances (ouvertes et fermées).
   * @returns {Promise<Array>}
   */
  async list() {
    const response = await api.get('/sessions');
    return response.data;
  },

  /**
   * Crée une nouvelle session de présence.
   * @param {Object} sessionData - { cours_name, date }
   */
  async create(sessionData) {
    const response = await api.post('/sessions', sessionData);
    return response.data;
  },

  /**
   * Active ou désactive une session (bascule automatique côté backend).
   * @param {string|number} sessionId - ID de la session.
   */
  async toggleStatus(sessionId) {
    const response = await api.put(`/sessions/${sessionId}/toggle`);
    return response.data;
  },

  /**
   * Récupère la session actuellement active.
   */
  async getActive() {
    const response = await api.get('/sessions/active');
    return response.data;
  },

  /**
   * Supprime une séance et les présences associées (à utiliser après exportation).
   * @param {string|number} sessionId - ID de la séance.
   */
  async delete(sessionId) {
    const response = await api.delete(`/sessions/${sessionId}`);
    return response.data;
  },
};
