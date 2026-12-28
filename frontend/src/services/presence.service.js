import api from './api';

/**
 * Service de gestion des présences.
 * Endpoints alignés avec le backend :
 *  - POST   /api/presences/confirm
 *  - GET    /api/sessions/:id/presences
 *  - DELETE /api/sessions/:id/presences/:userId
 *  - GET    /api/presences/my-history
 */
export const presenceService = {
  /**
   * Confirme la présence de l'utilisateur connecté pour la séance active.
   */
  async confirm() {
    const response = await api.post('/presences/confirm');
    return response.data;
  },

  /**
   * Récupère la liste des présences pour une session donnée.
   * @param {string|number} sessionId - ID de la session.
   * @returns {Promise<Array>} [{ id, username, confirmation_time }]
   */
  async listBySession(sessionId) {
    const response = await api.get(`/sessions/${sessionId}/presences`);
    return response.data;
  },

  /**
   * Retire la présence confirmée d'un utilisateur pour une session (délégué).
   * @param {string|number} sessionId - ID de la session.
   * @param {string|number} userId - ID de l'utilisateur.
   * @returns {Promise<{message: string}>}
   */
  async remove(sessionId, userId) {
    const response = await api.delete(`/sessions/${sessionId}/presences/${userId}`);
    return response.data;
  },

  /**
   * Récupère l'historique de présence de l'utilisateur connecté.
   * @returns {Promise<Array>} [{ id, date, cours_name, confirmation_time }]
   */
  async getMyHistory() {
    const response = await api.get('/presences/my-history');
    return response.data;
  },
};
