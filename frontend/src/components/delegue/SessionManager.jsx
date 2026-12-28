import React, { useEffect, useState } from 'react';
import { pdfService } from '../../services/pdf.service';

/**
 * Composant Gestionnaire de Séances
 * Création (cours_name + date) et liste de toutes les séances (ouvertes et
 * fermées) avec bouton Ouvrir/Fermer par ligne — indispensable car une séance
 * est créée fermée (is_active: 0) et n'apparaît donc pas via /sessions/active.
 * Reçoit le contrôleur useSessionManagement partagé en prop.
 */
const SessionManager = ({ controller }) => {
  const { activeSession, sessions, loading, error, createSession, toggleSession, getSessions, deleteSession } = controller || {};
  const [sessionData, setSessionData] = useState({ cours_name: '', date: '' });
  const [status, setStatus] = useState(null); // { type: 'success'|'error', text }
  const [togglingId, setTogglingId] = useState(null);
  const [sessionToDelete, setSessionToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exportingId, setExportingId] = useState(null);

  // Charger la liste des séances au montage
  useEffect(() => {
    getSessions().catch(() => {});
  }, [getSessions]);

  const isOpen = (s) => s?.is_active === 1 || s?.is_active === true;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSessionData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    try {
      const created = await createSession(sessionData);
      setSessionData({ cours_name: '', date: '' });
      setStatus({
        type: 'success',
        text: `Séance « ${created?.cours_name} » créée et fermée. Cliquez sur « Ouvrir » pour autoriser les confirmations.`,
      });
      // Rafraîchit la liste pour afficher immédiatement la nouvelle séance
      getSessions().catch(() => {});
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    }
  };

  const handleToggle = async (session) => {
    setStatus(null);
    setTogglingId(session.id);
    try {
      await toggleSession(session.id);
      const nowOpen = !isOpen(session);
      setStatus({
        type: 'success',
        text: nowOpen
          ? `Séance « ${session.cours_name} » ouverte : les élèves peuvent confirmer leur présence.`
          : `Séance « ${session.cours_name} » fermée : les confirmations sont bloquées.`,
      });
      // La liste n'est plus à jour après le toggle
      getSessions().catch(() => {});
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setTogglingId(null);
    }
  };

  const handleExport = async (session) => {
    setStatus(null);
    setExportingId(session.id);
    try {
      await pdfService.downloadPresencePDF(
        session.id,
        `liste-presence-${session.cours_name || 'seance'}-${session.id}.pdf`
      );
      setStatus({ type: 'success', text: `Export PDF de « ${session.cours_name} » téléchargé.` });
    } catch (err) {
      setStatus({ type: 'error', text: err.message || 'Erreur lors de l\'export PDF' });
    } finally {
      setExportingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!sessionToDelete) return;
    setStatus(null);
    setDeleting(true);
    try {
      await deleteSession(sessionToDelete.id);
      setStatus({
        type: 'success',
        text: `Séance « ${sessionToDelete.cours_name} » supprimée (présences associées supprimées).`,
      });
      setSessionToDelete(null);
      getSessions().catch(() => {});
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Formulaire de Création */}
      <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Nouvelle Séance</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="cours_name" className="block text-xs font-medium text-gray-500 mb-1">Titre du cours</label>
            <input
              id="cours_name"
              name="cours_name"
              value={sessionData.cours_name}
              onChange={handleInputChange}
              placeholder="ex: Algorithmique L1"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              required
            />
          </div>
          <div>
            <label htmlFor="session-date" className="block text-xs font-medium text-gray-500 mb-1">Date</label>
            <input
              id="session-date"
              name="date"
              type="date"
              value={sessionData.date}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:bg-indigo-300"
          >
            {loading ? 'Création...' : 'Créer la séance'}
          </button>
        </form>
      </div>

      {/* État de la Séance Active */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex justify-between items-center gap-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">Séance Active</h2>
              {activeSession ? (
                <div className="mt-2">
                  <p className="text-2xl font-bold text-indigo-600">{activeSession.cours_name}</p>
                  <p className="text-sm text-gray-500">
                    {activeSession.date
                      ? new Date(activeSession.date).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
                      : ''}
                  </p>
                </div>
              ) : (
                <p className="text-gray-500 mt-2 italic">Aucune séance ouverte — ouvrez une séance dans la liste ci-dessous</p>
              )}
            </div>

            {activeSession && (
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${isOpen(activeSession) ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {isOpen(activeSession) ? 'OUVERTE' : 'FERMÉE'}
              </span>
            )}
          </div>

          {(error || status) && (
            <div
              className={`mt-4 p-3 text-sm rounded-lg border ${
                (status?.type || (error ? 'error' : 'success')) === 'success'
                  ? 'text-green-700 bg-green-50 border-green-200'
                  : 'text-red-600 bg-red-50 border-red-200'
              }`}
            >
              {status?.text || error}
            </div>
          )}
        </div>

        {/* Liste des séances : ouverture/fermeture individuelles */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800">Toutes les Séances</h2>
            <p className="text-xs text-gray-500">Une seule séance peut être ouverte à la fois : ouvrir une séance ferme automatiquement les autres.</p>
          </div>

          {loading && (!sessions || sessions.length === 0) ? (
            <div className="p-8 text-center text-gray-500">Chargement des séances...</div>
          ) : sessions && sessions.length > 0 ? (
            <ul className="divide-y divide-gray-100">
              {sessions.map((s) => (
                <li key={s.id} className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`shrink-0 text-xs font-bold px-2 py-0.5 rounded-full ${isOpen(s) ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}>
                      {isOpen(s) ? 'OUVERTE' : 'FERMÉE'}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {s.cours_name}
                        {activeSession?.id === s.id && (
                          <span className="ml-2 text-xs font-semibold text-indigo-600 align-middle">↳ active</span>
                        )}
                      </p>
                      <p className="text-xs text-gray-500">
                        {s.date ? new Date(s.date).toLocaleDateString('fr-FR', { dateStyle: 'long' }) : '—'}
                        {' · '}(#{s.id})
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <button
                      onClick={() => handleExport(s)}
                      disabled={exportingId === s.id}
                      className="px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                      title="Exporter la liste de présence en PDF"
                    >
                      {exportingId === s.id ? 'Export...' : 'Exporter PDF'}
                    </button>
                    <button
                      onClick={() => handleToggle(s)}
                      disabled={loading && togglingId === s.id}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60 ${
                        isOpen(s)
                          ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                          : 'bg-green-50 text-green-700 hover:bg-green-100'
                      }`}
                    >
                      {loading && togglingId === s.id ? 'Traitement...' : isOpen(s) ? 'Fermer' : 'Ouvrir'}
                    </button>
                    <button
                      onClick={() => { setStatus(null); setSessionToDelete(s); }}
                      disabled={deleting && sessionToDelete?.id === s.id}
                      className="px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60 bg-red-50 text-red-600 hover:bg-red-100"
                      title="Supprimer la séance et les présences (après exportation)"
                    >
                      Supprimer
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-8 text-center text-gray-500 italic">
              Aucune séance pour le moment — créez-en une puis ouvrez-la ici.
            </div>
          )}
        </div>
      </div>

      {/* Confirmation de suppression (après exportation) */}
      {sessionToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => !deleting && setSessionToDelete(null)}>
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="px-6 py-4 bg-red-600 text-white flex items-center gap-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <h3 className="text-lg font-semibold">Supprimer la séance</h3>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-700">
                Voulez-vous vraiment supprimer la séance{' '}
                <span className="font-semibold text-gray-900">« {sessionToDelete.cours_name} »</span>
                {sessionToDelete.date ? (
                  <span className="text-gray-500"> du {new Date(sessionToDelete.date).toLocaleDateString('fr-FR')}</span>
                ) : null}
                {' '}?
              </p>
              <p className="mt-2 text-xs text-gray-500">
                Cette action est irréversible. La séance et toutes les présences associées seront supprimées.
                Assurez-vous d&apos;avoir exporté le PDF avant de supprimer.
              </p>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setSessionToDelete(null)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                  disabled={deleting}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleDeleteConfirm}
                  disabled={deleting}
                  className="bg-red-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors disabled:bg-red-300 flex items-center gap-2"
                >
                  {deleting && (
                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                    </svg>
                  )}
                  {deleting ? 'Suppression...' : 'Supprimer définitivement'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionManager;
