import { useCallback, useMemo, useState } from 'react';
import { AuthContext, readStoredUser } from './AuthContext';
import api from '../services/api';
import { getApiErrorMessage } from '../utils/apiError';

/**
 * Fournisseur d'authentification.
 * Centralise l'état utilisateur, la connexion, la déconnexion et la mise à jour
 * du profil pour éviter que chaque composant ait sa propre copie de l'état.
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Authentifie l'utilisateur et persiste le jeton + le profil.
   * @param {{username: string, password: string}} credentials
   */
  const login = useCallback(async (credentials) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/auth/login', credentials);
      const { token, user: authenticatedUser } = response.data;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(authenticatedUser));
      setUser(authenticatedUser);
      return { success: true, user: authenticatedUser };
    } catch (err) {
      const message = getApiErrorMessage(err, 'Une erreur est survenue lors de la connexion');
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Déconnecte l'utilisateur et purge la session locale.
   */
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setError(null);
  }, []);

  /**
   * Recharge le profil depuis le localStorage.
   */
  const refreshUser = useCallback(() => {
    setUser(readStoredUser());
  }, []);

  /**
   * Fusionne les champs modifiés du profil courant et les persiste.
   * Utilisé après une modification de compte côté élève.
   * @param {Object} updatedUser
   */
  const updateCurrentUser = useCallback((updatedUser) => {
    if (!updatedUser) return;
    setUser((previousUser) => {
      const mergedUser = { ...(previousUser || {}), ...updatedUser };
      localStorage.setItem('user', JSON.stringify(mergedUser));
      return mergedUser;
    });
  }, []);

  /**
   * Indique si un jeton est présent localement.
   * @returns {boolean}
   */
  const isAuthenticated = useCallback(() => Boolean(localStorage.getItem('token')), []);

  const value = useMemo(
    () => ({
      user,
      loading,
      error,
      login,
      logout,
      isAuthenticated,
      refreshUser,
      updateCurrentUser,
    }),
    [user, loading, error, login, logout, isAuthenticated, refreshUser, updateCurrentUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
