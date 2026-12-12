import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import UserTable from '../../components/delegue/UserTable';
import UserForm from '../../components/delegue/UserForm';
import SessionManager from '../../components/delegue/SessionManager';
import PresenceList from '../../components/delegue/PresenceList';
import { useAuth } from '../../hooks/useAuth';
import { useUserManagement } from '../../hooks/useUserManagement';
import { useSessionManagement } from '../../hooks/useSessionManagement';

/**
 * Dashboard du Délégué
 * Interface centrale pour la gestion des utilisateurs et des séances de présence.
 * Les contrôleurs (users + séances) sont instanciés une seule fois ici,
 * puis partagés via props pour que tous les composants restent synchronisés.
 */
const TABS = [
  { id: 'utilisateurs', label: 'Gestion des Utilisateurs' },
  { id: 'sessions', label: 'Gestion des Séances' },
];

const DelegueDashboard = () => {
  const [activeTab, setActiveTab] = useState('utilisateurs');
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Contrôleurs partagés entre les composants du dashboard
  const usersController = useUserManagement();
  const sessionController = useSessionManagement();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-indigo-700 text-white shadow-lg px-6 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Dashboard Délégué</h1>
          <p className="text-indigo-100 text-sm">
            Bienvenue, {user?.username ?? 'invité'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {user?.role && (
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/40 ring-1 ring-indigo-300/40 uppercase tracking-wide">
              {user.role}
            </span>
          )}
          <button
            onClick={handleLogout}
            className="bg-indigo-600 hover:bg-indigo-500 transition-colors px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
          >
            <span>Déconnexion</span>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </header>

      {/* Navigation Onglets */}
      <nav className="bg-white border-b px-6 flex gap-8">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-4 px-2 font-medium transition-colors border-b-2 ${
              activeTab === tab.id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Contenu Principal */}
      <main className="flex-1 p-6">
        {activeTab === 'utilisateurs' ? (
          <div className="max-w-6xl mx-auto space-y-6">
            <UserForm controller={usersController} />
            <UserTable controller={usersController} />
          </div>
        ) : (
          <div className="max-w-6xl mx-auto space-y-8">
            <SessionManager controller={sessionController} />
            <PresenceList controller={sessionController} />
          </div>
        )}
      </main>
    </div>
  );
};

export default DelegueDashboard;
