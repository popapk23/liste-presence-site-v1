import { useState, useCallback } from 'react';
import { sessionService } from '../services/session.service';
import { isSessionOpen } from '../utils/presence';
import { getApiErrorMessage } from '../utils/apiError';

/**
 * Hook de gestion des séances de présence.
 * Gère la liste des séances, la séance active, la création, l'ouverture/fermeture
 * et la suppression. Aucun chargement automatique n'est déclenché ici :
 * chaque page appelle explicitement la méthode dont elle a besoin.
 */
export const useSessionManagement = () => {
  const [activeSession, setActiveSession] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Récupère la séance actuellement active.
   * @param {{silent?: boolean}} [options] - silent évite de modifier l'état loading (polling).
   */
  const getActiveSession = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    if (!silent) setError(null);
    try {
      const data = await sessionService.getActive();
      setActiveSession(data || null);
      return data;
    } catch (err) {
      // Le backend renvoie 404 quand aucune séance n'est ouverte : cas normal.
      if (err?.response?.status === 404) {
        setActiveSession(null);
        return null;
      }
      const message = getApiErrorMessage(err, 'Erreur lors de la récupération de la séance active');
      if (!silent) setError(message);
      throw new Error(message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  /**
   * Récupère toutes les séances (ouvertes et fermées).
   */
  const getSessions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await sessionService.list();
      const list = data || [];
      setSessions(list);
      const currentActive = list.find(isSessionOpen) || null;
      setActiveSession(currentActive);
      return list;
    } catch (err) {
      const message = getApiErrorMessage(err, 'Erreur lors de la récupération des séances');
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Crée une séance (toujours fermée à la création) et l'ajoute à la liste locale.
   * @param {{cours_name: string, date: string}} sessionData
   */
  const createSession = useCallback(async (sessionData) => {
    setLoading(true);
    setError(null);
    try {
      const created = await sessionService.create(sessionData);
      setSessions((previous) => [
        created,
        ...previous.filter((item) => String(item.id) !== String(created.id)),
      ]);
      return created;
    } catch (err) {
      const message = getApiErrorMessage(err, 'Erreur lors de la création de la séance');
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Bascule l'état ouvert/fermé d'une séance puis resynchronise la liste
   * (le backend ferme automatiquement les autres séances lors d'une ouverture).
   * @param {string|number} sessionId
   * @returns {Promise<{isActive: boolean}>}
   */
  const toggleSession = useCallback(async (sessionId) => {
    setLoading(true);
    setError(null);
    try {
      const result = await sessionService.toggleStatus(sessionId);
      const isActive = result?.is_active === 1 || result?.is_active === true;
      const refreshed = await sessionService.list();
      const list = refreshed || [];
      setSessions(list);
      setActiveSession(list.find(isSessionOpen) || null);
      return { isActive };
    } catch (err) {
      const message = getApiErrorMessage(err, 'Erreur lors du changement d\'état de la séance');
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Supprime une séance et ses présences.
   * @param {string|number} sessionId
   */
  const deleteSession = useCallback(async (sessionId) => {
    setLoading(true);
    setError(null);
    try {
      const result = await sessionService.delete(sessionId);
      setSessions((previous) =>
        previous.filter((item) => String(item.id) !== String(sessionId))
      );
      setActiveSession((previous) =>
        previous && String(previous.id) === String(sessionId) ? null : previous
      );
      return result;
    } catch (err) {
      const message = getApiErrorMessage(err, 'Erreur lors de la suppression de la séance');
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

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
