import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import DelegueLayout from './components/layout/DelegueLayout';
import EleveLayout from './components/layout/EleveLayout';
import ProtectedRoute from './components/routing/ProtectedRoute';
import HomeRedirect from './components/routing/HomeRedirect';
import SeancesListPage from './pages/delegue/SeancesListPage';
import SeanceDetailPage from './pages/delegue/SeanceDetailPage';
import UtilisateursPage from './pages/delegue/UtilisateursPage';
import PresencePage from './pages/eleve/PresencePage';
import HistoriquePage from './pages/eleve/HistoriquePage';
import ComptePage from './pages/eleve/ComptePage';

/**
 * Routage principal de l'application.
 * Chaque fonctionnalité dispose désormais de sa propre URL :
 *  - Espace délégué : /delegue/seances, /delegue/seances/:sessionId, /delegue/utilisateurs
 *  - Espace élève   : /eleve/presence, /eleve/historique, /eleve/compte
 * Les anciennes URL /dashboard-delegue et /dashboard-eleve redirigent vers les nouvelles.
 */
function App() {
  return (
    <Router>
      <Routes>
        {/* Page publique de connexion */}
        <Route path="/login" element={<Login />} />

        {/* Espace délégué (admin) */}
        <Route
          path="/delegue"
          element={
            <ProtectedRoute allowedRole="delegue">
              <DelegueLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="seances" replace />} />
          <Route path="seances" element={<SeancesListPage />} />
          <Route path="seances/:sessionId" element={<SeanceDetailPage />} />
          <Route path="utilisateurs" element={<UtilisateursPage />} />
        </Route>

        {/* Espace élève */}
        <Route
          path="/eleve"
          element={
            <ProtectedRoute allowedRole="eleve">
              <EleveLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="presence" replace />} />
          <Route path="presence" element={<PresencePage />} />
          <Route path="historique" element={<HistoriquePage />} />
          <Route path="compte" element={<ComptePage />} />
        </Route>

        {/* Anciennes URL : redirection vers les nouvelles pages */}
        <Route
          path="/dashboard-delegue"
          element={
            <ProtectedRoute allowedRole="delegue">
              <Navigate to="/delegue/seances" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard-eleve"
          element={
            <ProtectedRoute allowedRole="eleve">
              <Navigate to="/eleve/presence" replace />
            </ProtectedRoute>
          }
        />

        {/* Redirection par défaut selon l'état de connexion */}
        <Route path="/" element={<HomeRedirect />} />
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </Router>
  );
}

export default App;
