import api from './api';

/**
 * Extrait un message d'erreur lisible d'une réponse en erreur axios.
 * Cas particulier : quand responseType est 'blob' (notre cas), le corps
 * d'erreur JSON du backend est lui-même stocké dans un Blob.
 * @param {Object} err - Erreur axios.
 * @param {string} fallback - Message par défaut.
 * @returns {Promise<string>}
 */
const extractErrorMessage = async (err, fallback) => {
  const data = err?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      return parsed?.error || parsed?.message || fallback;
    } catch {
      return fallback;
    }
  }
  return data?.error || data?.message || fallback;
};

/**
 * Service de génération de rapports PDF.
 * Backend : GET /api/sessions/:id/export (renvoie un fichier binaire PDF).
 */
export const pdfService = {
  /**
   * Télécharge la liste de présence d'une séance en PDF et déclenche le téléchargement.
   * @param {string|number} sessionId - ID de la séance.
   * @param {string} [filename] - Nom du fichier téléchargé.
   * @throws {Error} Avec un message lisible si le serveur renvoie une erreur.
   */
  async downloadPresencePDF(sessionId, filename) {
    try {
      const response = await api.get(`/sessions/${sessionId}/export`, {
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename || `liste-presence-seance-${sessionId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      const message = await extractErrorMessage(err, 'Erreur lors de l\'export PDF');
      throw new Error(message);
    }
  },
};
