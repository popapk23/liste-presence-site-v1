import { useState, useCallback } from 'react';
import api from '../services/api';

/**
 * Hook pour la gestion des présences.
 * Gère la confirmation de présence, la récupération des listes et l'historique.
 */
export const usePresenceManagement = () => {
  const [presences, setPresences] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Confirme la présence de l'utilisateur connecté pour la session active.
   * Le backend utilise le token JWT et la séance active : aucun argument n'est requis.
   */
  const confirmPresence = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/presences/confirm');
      return response.data;
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors de la confirmation de présence';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Récupère la liste des présents pour une session donnée
   * @param {string|number} sessionId - ID de la session
   */
  const getPresences = useCallback(async (sessionId) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/sessions/${sessionId}/presences`);
      setPresences(response.data);
      return response.data;
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors de la récupération des présences';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Récupère l'historique de présence de l'utilisateur connecté
   * Format : [{ id, date, cours_name, confirmation_time }]
   */
  const getMyHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/presences/my-history');
      setHistory(response.data);
      return response.data;
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors de la récupération de l\'historique';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    presences,
    history,
    loading,
    error,
    confirmPresence,
    getPresences,
    getMyHistory,
  };
};
