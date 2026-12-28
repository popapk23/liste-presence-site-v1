import { useState, useCallback } from 'react';
import { userService } from '../services/user.service';
import { getApiErrorMessage } from '../utils/apiError';

/**
 * Hook de gestion des utilisateurs.
 * Centralise les appels API (via userService) et l'état de la liste.
 */
export const useUserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Récupère la liste complète des utilisateurs.
   */
  const getUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await userService.list();
      setUsers(data || []);
      return data;
    } catch (err) {
      const message = getApiErrorMessage(err, 'Erreur lors de la récupération des utilisateurs');
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Crée un utilisateur et l'ajoute à la liste locale.
   * @param {{username: string, password: string, role: string}} userData
   */
  const createUser = useCallback(async (userData) => {
    setLoading(true);
    setError(null);
    try {
      const created = await userService.create(userData);
      setUsers((previous) => [
        ...previous.filter((item) => item.id !== created.id),
        created,
      ]);
      return created;
    } catch (err) {
      const message = getApiErrorMessage(err, 'Erreur lors de la création de l\'utilisateur');
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Met à jour un utilisateur et fusionne le résultat dans la liste locale.
   * @param {string|number} id
   * @param {Object} userData
   */
  const updateUser = useCallback(async (id, userData) => {
    setLoading(true);
    setError(null);
    try {
      const updatedUser = await userService.update(id, userData);
      setUsers((previous) =>
        previous.map((item) => (item.id === id ? { ...item, ...updatedUser } : item))
      );
      return updatedUser;
    } catch (err) {
      const message = getApiErrorMessage(err, 'Erreur lors de la modification de l\'utilisateur');
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Supprime un utilisateur de la liste locale après confirmation serveur.
   * @param {string|number} id
   */
  const deleteUser = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    try {
      await userService.delete(id);
      setUsers((previous) => previous.filter((item) => item.id !== id));
      return { success: true };
    } catch (err) {
      const message = getApiErrorMessage(err, 'Erreur lors de la suppression de l\'utilisateur');
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Importe plusieurs utilisateurs puis recharge la liste complète.
   * @param {Array|{users: Array}} importData
   */
  const importUsers = useCallback(async (importData) => {
    setLoading(true);
    setError(null);
    try {
      const payload = Array.isArray(importData) ? { users: importData } : importData;
      const result = await userService.importMany(payload);
      const refreshedUsers = await userService.list();
      setUsers(refreshedUsers || []);
      return result;
    } catch (err) {
      const message = getApiErrorMessage(err, 'Erreur lors de l\'importation massive');
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    users,
    loading,
    error,
    getUsers,
    createUser,
    updateUser,
    deleteUser,
    importUsers,
  };
};
