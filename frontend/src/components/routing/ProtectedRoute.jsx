import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getHomePath } from '../../utils/roles';
import Spinner from '../ui/Spinner';

/**
 * Protège une route authentifiée et, si allowedRole est fourni, vérifie le rôle.
 * - Non connecté : redirection vers /login (la page demandée est mémorisée).
 * - Mauvais rôle : redirection vers l'espace personnel de l'utilisateur.
 */
const ProtectedRoute = ({ allowedRole, children }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="h-8 w-8 text-indigo-600" />
      </div>
    );
  }

  if (!isAuthenticated() || !user?.role) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={getHomePath(user.role)} replace />;
  }

  return children;
};

export default ProtectedRoute;
