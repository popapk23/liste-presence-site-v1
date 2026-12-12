 import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

/**
 * Hook pour la gestion de l'authentification.
 * Gère le login, logout, et la persistance des informations utilisateur.
 */
export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialisation : récupérer l'utilisateur depuis le localStorage
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Erreur lors du parsing de l\'utilisateur stocké', e);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  }, []);

  /**
   * Fonction de connexion
   * @param {Object} credentials - { username, password } (format attendu par le backend)
   */
  const login = useCallback(async (credentials) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/auth/login', credentials);
      const { token, user } = response.data;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      setUser(user);
      return { success: true, user };
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.message || 'Une erreur est survenue lors de la connexion';
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fonction de déconnexion
   */
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setError(null);
  }, []);

  /**
   * Recharge l'utilisateur depuis le localStorage (après une mise à jour du profil).
   */
  const refreshUser = useCallback(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Erreur lors du parsing de l\'utilisateur stocké', e);
      }
    }
  }, []);

  /**
   * Vérifie si l'utilisateur est authentifié
   * @returns {boolean}
   */
  const isAuthenticated = () => {
    return !!localStorage.getItem('token');
  };

  return {
    user,
    loading,
    error,
    login,
    logout,
    isAuthenticated,
    refreshUser,
  };
};
