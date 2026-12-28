import { useState, useCallback, useEffect } from 'react';
import api from '../services/api';

/**
 * Hook pour la gestion des séances de présence.
 * Gère la création, l'ouverture/fermeture (PUT /sessions/:id/toggle)
 * et la récupération de la séance active.
 */
export const useSessionManagement = () => {
  const [activeSession, setActiveSession] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Récupère la séance actuellement active
   */
  const getActiveSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/sessions/active');
      setActiveSession(response.data);
      return response.data;
    } catch (err) {
      // Si aucune session active, le backend renvoie 404, on traite cela comme null
      if (err.response?.status === 404) {
        setActiveSession(null);
        return null;
      }
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors de la récupération de la séance active';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Récupère toutes les séances (ouvertes et fermées).
   * Nécessaire pour pouvoir rouvrir une séance créée fermée
   * (GET /sessions/active ne renvoie que les séances ouvertes).
   */
  const getSessions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/sessions');
      setSessions(response.data);
      return response.data;
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors de la récupération des séances';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Crée une nouvelle séance
   * @param {Object} sessionData - { cours_name, date }
   */
  const createSession = useCallback(async (sessionData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/sessions', sessionData);
      // La séance est créée fermée (is_active: 0) : on ne la considère pas
      // comme séance active tant qu'elle n'est pas ouverte.
      return response.data;
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors de la création de la séance';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Bascule l'état ouvert/fermé de la séance dont l'ID est passé.
   * Le backend ne prend pas de corps : il inverse simplement l'état actuel.
   * @param {number} sessionId - ID de la séance à basculer
   */
  const toggleSession = useCallback(async (sessionId) => {
    setLoading(true);
    setError(null);
    try {
      await api.put(`/sessions/${sessionId}/toggle`);
      // Recharge la séance active pour resynchroniser l'état local
      const updated = await getActiveSession();
      return updated;
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors du changement d\'état de la séance';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, [getActiveSession]);

  /**
   * Supprime une séance et toutes les présences associées.
   * À utiliser après exportation du rapport PDF.
   * @param {number} sessionId - ID de la séance à supprimer
   */
  const deleteSession = useCallback(async (sessionId) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.delete(`/sessions/${sessionId}`);
      setActiveSession((prev) => (prev?.id === sessionId ? null : prev));
      await getActiveSession().catch(() => {});
      return response.data;
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors de la suppression de la séance';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, [getActiveSession]);

  // Charger la session active au montage du hook si nécessaire
  useEffect(() => {
    getActiveSession().catch(() => {});
  }, [getActiveSession]);

  return {
    activeSession,
    sessions,
    loading,
    error,
    getActiveSession,
    getSessions,
    createSession,
    toggleSession,
    deleteSession,
  };
};
