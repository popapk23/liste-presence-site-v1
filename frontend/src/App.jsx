import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import Login from './pages/Login';
import DelegueDashboard from './pages/dashboards/DelegueDashboard';
import EleveDashboard from './pages/dashboards/EleveDashboard';

/**
 * Composant de protection de route.
 * Redirige vers /login si l'utilisateur n'est pas authentifié.
 */
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return isAuthenticated() ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Route publique de connexion */}
        <Route path="/login" element={<Login />} />

        {/* Routes protégées pour le délégué */}
        <Route
          path="/dashboard-delegue"
          element={
            <ProtectedRoute>
              <DelegueDashboard />
            </ProtectedRoute>
          }
        />

        {/* Routes protégées pour l'élève */}
        <Route
          path="/dashboard-eleve"
          element={
            <ProtectedRoute>
              <EleveDashboard />
            </ProtectedRoute>
          }
        />

        {/* Redirection par défaut vers le login */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
