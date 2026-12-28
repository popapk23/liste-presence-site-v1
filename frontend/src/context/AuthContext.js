import { createContext } from 'react';

/**
 * Contexte d'authentification partagé par toute l'application.
 * Un seul état utilisateur est ainsi synchronisé entre le routeur, les
 * layouts et les pages (profil mis à jour, déconnexion, etc.).
 */
export const AuthContext = createContext(null);

/**
 * Lit l'utilisateur persisté dans le localStorage.
 * @returns {Object|null}
 */
export const readStoredUser = () => {
  const storedUser = localStorage.getItem('user');
  if (!storedUser) return null;

  try {
    return JSON.parse(storedUser);
  } catch {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    return null;
  }
};
