import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

/**
 * Hook d'accès au contexte d'authentification.
 * Gère le login, le logout et la synchronisation du profil utilisateur.
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé à l\'intérieur d\'un AuthProvider.');
  }
  return context;
};
