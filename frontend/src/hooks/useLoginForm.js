import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { getHomePath } from '../utils/roles';

/**
 * État et soumission du formulaire de connexion.
 * Gère aussi la redirection d'un utilisateur déjà connecté vers son espace.
 */
export const useLoginForm = () => {
  const { login, loading, error, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState({ identifiant: '', motDePasse: '' });

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    setCredentials((previous) => ({ ...previous, [name]: value }));
  }, []);

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();

      // Le hook useAuth et le backend attendent { username, password }.
      const result = await login({
        username: credentials.identifiant,
        password: credentials.motDePasse,
      });

      if (result.success) {
        const homePath = getHomePath(result.user.role);
        if (homePath === '/login') {
          console.error('Rôle utilisateur inconnu:', result.user.role);
        } else {
          navigate(homePath);
        }
      }
    },
    [credentials, login, navigate]
  );

  // Un utilisateur déjà connecté n'a pas besoin de revoir le formulaire.
  // Un rôle inconnu ne déclenche aucune redirection pour éviter une boucle sur /login.
  const homePath = user?.role ? getHomePath(user.role) : null;
  const redirectTo =
    isAuthenticated() && homePath && homePath !== '/login' ? homePath : null;

  return {
    credentials,
    loading,
    error,
    handleChange,
    handleSubmit,
    redirectTo,
  };
};
