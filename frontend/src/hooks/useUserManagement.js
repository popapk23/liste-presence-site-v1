import { useState, useCallback } from 'react';
import api from '../services/api';
import { userService } from '../services/user.service';

/**
 * Hook pour la gestion des utilisateurs.
 * Permet la récupération de la liste, la création (username/password/role)
 * et l'importation massive ({ users: [...] }).
 */
export const useUserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Récupère la liste des utilisateurs
   */
  const getUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/users');
      setUsers(response.data);
      return response.data;
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors de la récupération des utilisateurs';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Crée un nouvel utilisateur
   * @param {Object} userData - { username, password, role } ('eleve' ou 'delegue')
   */
  const createUser = useCallback(async (userData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/users', userData);
      // Mise à jour locale de la liste
      setUsers((prev) => [
        ...prev.filter((u) => u.id !== response.data.id),
        response.data,
      ]);
      return response.data;
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors de la création de l\'utilisateur';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Met à jour un utilisateur
   * @param {string|number} id - ID de l'utilisateur
   * @param {Object} userData - Données de mise à jour
   */
  const updateUser = useCallback(async (id, userData) => {
    setLoading(true);
    setError(null);
    try {
      const updatedUser = await userService.update(id, userData);
      // Mise à jour locale de la liste (fusion pour conserver created_at non renvoyé)
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...updatedUser } : u)));
      return updatedUser;
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors de la modification de l\'utilisateur';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Supprime un utilisateur
   * @param {string|number} id - ID de l'utilisateur
   */
  const deleteUser = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    try {
      await userService.delete(id);
      // Mise à jour locale de la liste pour refléter la suppression immédiatement
      setUsers((prev) => prev.filter((u) => u.id !== id));
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors de la suppression de l\'utilisateur';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Importation massive d'utilisateurs.
   * @param {Object|Array} importData - Tableau d'utilisateurs ou objet { users: [...] }
   *        (le backend attend un JSON { users: [...] }, pas un FormData)
   */
  const importUsers = useCallback(async (importData) => {
    setLoading(true);
    setError(null);
    try {
      const payload = Array.isArray(importData) ? { users: importData } : importData;
      const response = await api.post('/users/import', payload);
      // On rafraîchit la liste complète après un import
      await getUsers();
      return response.data;
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Erreur lors de l\'importation massive';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, [getUsers]);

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
