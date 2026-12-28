import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getHomePath } from '../../utils/roles';

/**
 * Redirige l'utilisateur vers son espace s'il est connecté, sinon vers la connexion.
 */
const HomeRedirect = () => {
  const { user, isAuthenticated } = useAuth();
  if (isAuthenticated() && user?.role) {
    return <Navigate to={getHomePath(user.role)} replace />;
  }
  return <Navigate to="/login" replace />;
};

export default HomeRedirect;
