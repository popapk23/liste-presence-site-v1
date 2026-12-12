import React, { useState, useEffect } from 'react';
import { presenceService } from '../../services/presence.service';
import { pdfService } from '../../services/pdf.service';

/**
 * Composant Liste de Présence
 * Affiche les utilisateurs ayant confirmé leur présence pour la séance active
 * (format { id, username, confirmation_time }) et permet l'export PDF réel
 * via GET /api/sessions/:id/export.
 * Reçoit le contrôleur useSessionManagement partagé en prop.
 */
const PresenceList = ({ controller }) => {
  const { activeSession } = controller || {};
  const [presences, setPresences] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  const isOpen = activeSession?.is_active === 1 || activeSession?.is_active === true;

  useEffect(() => {
    let cancelled = false;

    const fetchPresences = async () => {
      if (!activeSession?.id) return;
      setLoading(true);
      setError(null);
      try {
        const data = await presenceService.listBySession(activeSession.id);
        if (!cancelled) setPresences(data || []);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Erreur lors de la récupération des présences');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchPresences();
    return () => { cancelled = true; };
  }, [activeSession?.id, activeSession?.is_active]);

  const handleExportPDF = async () => {
    if (!activeSession?.id) return;
    setExporting(true);
    try {
      await pdfService.downloadPresencePDF(activeSession.id, `liste-presence-${activeSession.cours_name || 'seance'}-${activeSession.id}.pdf`);
    } catch (err) {
      setError(err.message || 'Erreur lors de l\'export PDF');
    } finally {
      setExporting(false);
    }
  };

  if (!activeSession) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center text-gray-500 italic">
        Veuillez créer et ouvrir une séance pour voir la liste des présences.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-4 border-b border-gray-200 flex justify-between items-center gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Présences Confirmées</h2>
          <p className="text-xs text-gray-500">
            {presences.length} présent(s) — {isOpen ? 'séance ouverte' : 'séance fermée'}
          </p>
        </div>
        <button
          onClick={handleExportPDF}
          disabled={exporting}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:bg-indigo-300"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.707.293V19a2 2 0 01-2 2z" />
          </svg>
          {exporting ? 'Génération...' : 'Export PDF'}
        </button>
      </div>

      <div className="p-6">
        {loading ? (
          <div className="text-center py-10 text-gray-500">Chargement des présences...</div>
        ) : error ? (
          <div className="text-center py-10 text-red-500">{error}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {presences.length > 0 ? (
              presences.map((p) => (
                <div key={p.id} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="h-8 w-8 shrink-0 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-xs">
                    {(p.username || '?')[0].toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium text-gray-800 truncate">{p.username}</span>
                    <span className="text-xs text-gray-400">
                      {p.confirmation_time
                        ? new Date(p.confirmation_time).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
                        : ''}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-10 text-gray-500 italic">
                Aucun élève n'a encore confirmé sa présence.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PresenceList;
