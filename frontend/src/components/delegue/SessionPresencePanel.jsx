import React from 'react';
import Icon from '../ui/Icon';
import Spinner from '../ui/Spinner';
import StatusAlert from '../ui/StatusAlert';
import PresenceRemoveModal from './PresenceRemoveModal';
import { useSessionPresences } from '../../hooks/delegue/useSessionPresences';
import { formatTime, formatTimeWithSeconds } from '../../utils/date';

/**
 * Panneau des présences confirmées pour une séance.
 * Les données sont actualisées automatiquement toutes les 5 secondes.
 * Chaque présence peut être retirée par le délégué après confirmation.
 */
const SessionPresencePanel = ({ sessionId }) => {
  const {
    presences,
    loading,
    refreshing,
    error,
    lastUpdated,
    refresh,
    removeTarget,
    removing,
    removeError,
    feedback,
    requestRemove,
    cancelRemove,
    confirmRemove,
    dismissFeedback,
  } = useSessionPresences(sessionId);

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-gray-900">Présences confirmées</h2>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                {loading ? '…' : presences.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Mise à jour automatique toutes les 5 s
              {lastUpdated
                ? ` · Dernière actualisation à ${formatTimeWithSeconds(lastUpdated)}`
                : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50 sm:self-auto"
          >
            <Icon name="refresh" className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
              <Spinner className="h-5 w-5 text-indigo-600" />
              Chargement des présences...
            </div>
          ) : (
            <>
              {error && (
                <StatusAlert type="error" className="mb-4">
                  {error}
                </StatusAlert>
              )}
              {feedback && (
                <StatusAlert type={feedback.type} className="mb-4" onClose={dismissFeedback}>
                  {feedback.text}
                </StatusAlert>
              )}

              {presences.length === 0 ? (
                <div className="py-10 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                    <Icon name="users" className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-sm font-medium text-gray-700">
                    Aucun élève n&apos;a encore confirmé sa présence.
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Les confirmations apparaîtront ici automatiquement.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {presences.map((presence) => (
                    <li
                      key={presence.id ?? `${presence.username}-${presence.confirmation_time}`}
                      className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-700">
                        {(presence.username || '?').charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-900">
                          {presence.username}
                        </p>
                        <p className="text-xs text-gray-500">
                          {presence.confirmation_time
                            ? `Confirmé à ${formatTime(presence.confirmation_time)}`
                            : 'Heure non renseignée'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => requestRemove(presence)}
                        aria-label={`Retirer la présence de ${presence.username}`}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      >
                        <Icon name="trash" className="h-3.5 w-3.5" />
                        Retirer
                      </button>
                      <Icon name="checkCircle" className="h-5 w-5 shrink-0 text-emerald-500" />
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </section>

      {removeTarget && (
        <PresenceRemoveModal
          presence={removeTarget}
          removing={removing}
          error={removeError}
          onClose={cancelRemove}
          onConfirm={confirmRemove}
        />
      )}
    </>
  );
};

export default SessionPresencePanel;
