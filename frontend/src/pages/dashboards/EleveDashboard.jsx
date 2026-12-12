import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useSessionManagement } from '../../hooks/useSessionManagement';
import { usePresenceManagement } from '../../hooks/usePresenceManagement';
import ProfileEditor from '../../components/eleve/ProfileEditor';

/**
 * Dashboard de l'Élève
 * Permet de confirmer sa présence quand une séance est ouverte
 * (polling léger sur l'état de la séance) et consulte son historique.
 */
const EleveDashboard = () => {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const { activeSession, getActiveSession } = useSessionManagement();
  const { confirmPresence, getMyHistory, history, loading: historyLoading, error: presenceError } = usePresenceManagement();

  const [confirmState, setConfirmState] = useState(null); // { type: 'success'|'error', text }
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const isOpen = activeSession?.is_active === 1 || activeSession?.is_active === true;

  // Rafraîchir la séance active toutes les 15 secondes
  useEffect(() => {
    const interval = setInterval(() => {
      getActiveSession().catch(() => {});
    }, 15000);
    return () => clearInterval(interval);
  }, [getActiveSession]);

  // Charger l'historique au montage
  useEffect(() => {
    getMyHistory().catch(() => {});
  }, [getMyHistory]);

  // Après mise à jour du profil : synchronise le localStorage + l'état useAuth
  const handleProfileUpdated = (updatedUser) => {
    if (!updatedUser) return;
    localStorage.setItem('user', JSON.stringify({ ...user, ...updatedUser }));
    refreshUser();
  };

  const handleConfirm = async () => {
    setConfirming(true);
    setConfirmState(null);
    try {
      const result = await confirmPresence();
      const time = result?.presence?.confirmation_time
        ? new Date(result.presence.confirmation_time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
        : new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      setConfirmState({ type: 'success', text: `Votre présence a été confirmée à ${time}.` });
      setConfirmed(true);
      // Rafraîchit l'historique après la confirmation
      getMyHistory().catch(() => {});
    } catch (err) {
      setConfirmState({
        type: 'error',
        text: err.message || 'Erreur lors de la confirmation de présence.',
      });
      // Si la confirmation a déjà été faite, on marque comme confirmé quand même
      if (err.message?.includes('déjà été confirmée')) {
        setConfirmed(true);
      }
    } finally {
      setConfirming(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-emerald-700 text-white shadow-lg px-6 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Mon Espace Élève</h1>
          <p className="text-emerald-100 text-sm">Bienvenue, {user?.username ?? 'invité'}</p>
        </div>
        <div className="flex items-center gap-3">
          {user?.role && (
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/40 ring-1 ring-emerald-300/40 uppercase tracking-wide">
              {user.role}
            </span>
          )}
          <button
            onClick={handleLogout}
            className="bg-emerald-600 hover:bg-emerald-500 transition-colors px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
          >
            <span>Déconnexion</span>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-6 space-y-8">
        {/* Séance active + confirmation */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 text-center">
            {activeSession && isOpen ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 mb-1">Séance en cours</p>
                <h2 className="text-2xl font-bold text-gray-800">{activeSession.cours_name}</h2>
                <p className="text-sm text-gray-500 mt-1">
                  {activeSession.date
                    ? new Date(activeSession.date).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
                    : ''}
                </p>

                <div className="mt-8">
                  {confirmed ? (
                    <div className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Présence enregistrée
                    </div>
                  ) : (
                    <button
                      onClick={handleConfirm}
                      disabled={confirming}
                      className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white font-semibold px-8 py-4 rounded-xl text-lg shadow-lg shadow-emerald-200 transition-all hover:scale-[1.02] active:scale-100"
                    >
                      {confirming ? (
                        <>
                          <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                          </svg>
                          Confirmation...
                        </>
                      ) : (
                        <>
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          Confirmer ma présence
                        </>
                      )}
                    </button>
                  )}
                </div>
              </>
            ) : activeSession ? (
              <>
                <p className="text-sm text-gray-500">La séance existe mais est fermée :</p>
                <h2 className="text-xl font-bold text-gray-700 mt-1">{activeSession.cours_name}</h2>
                <p className="text-gray-500 mt-4">En attente de l'ouverture de la séance par le délégué...</p>
              </>
            ) : (
              <>
                <div className="mx-auto h-2 w-24 rounded-full bg-gray-200 overflow-hidden">
                  <div className="h-full animate-pulse bg-emerald-300 rounded-full" />
                </div>
                <p className="text-gray-500 mt-4">Aucune séance ouverte pour le moment. La page se met à jour automatiquement.</p>
              </>
            )}
          </div>

          {(confirmState || presenceError) && (
            <div
              className={`p-3 text-sm text-center ${
                (confirmState?.type || 'error') === 'success'
                  ? 'text-green-700 bg-green-50 border-t border-green-200'
                  : 'text-red-600 bg-red-50 border-t border-red-200'
              }`}
            >
              {confirmState?.text || presenceError}
            </div>
          )}
        </section>

        {/* Mon Compte — modification du profil élève */}
        <ProfileEditor user={user} onUserUpdated={handleProfileUpdated} />

        {/* Historique */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">Mon Historique de Présence</h2>
              <p className="text-xs text-gray-500">{history.length} présence(s) enregistrée(s)</p>
            </div>
            <button
              onClick={() => getMyHistory().catch(() => {})}
              className="text-sm text-emerald-700 hover:text-emerald-800 font-medium flex items-center gap-1"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Rafraîchir
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600 font-medium border-b">
                <tr>
                  <th className="px-6 py-3">Cours</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Confirmé le</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {historyLoading && history.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="px-6 py-10 text-center text-gray-500">Chargement de l'historique...</td>
                  </tr>
                ) : history.length > 0 ? (
                  history.map((h) => (
                    <tr key={h.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-3 font-medium text-gray-900">{h.cours_name || '—'}</td>
                      <td className="px-6 py-3 text-gray-600">
                        {h.date ? new Date(h.date).toLocaleDateString('fr-FR', { dateStyle: 'long' }) : '—'}
                      </td>
                      <td className="px-6 py-3 text-gray-600">
                        {h.confirmation_time
                          ? new Date(h.confirmation_time).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
                          : '—'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="px-6 py-10 text-center text-gray-500">Aucun enregistrement de présence.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
};

export default EleveDashboard;
