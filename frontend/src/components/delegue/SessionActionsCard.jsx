import React from 'react';
import Icon from '../ui/Icon';
import Spinner from '../ui/Spinner';
import StatusAlert from '../ui/StatusAlert';
import SessionStatusBadge from '../ui/SessionStatusBadge';

/**
 * Carte d'état et d'actions d'une séance : ouvrir/fermer, exporter, supprimer.
 */
const SessionActionsCard = ({
  isOpen,
  toggling,
  exporting,
  feedback,
  onToggle,
  onExport,
  onDeleteRequest,
  onDismissFeedback,
}) => (
  <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">État de la séance</p>
        <p className="mt-1 text-sm text-gray-600">
          {isOpen
            ? 'Ouverte : les élèves peuvent confirmer leur présence.'
            : 'Fermée : ouvrez-la pour autoriser les confirmations.'}
        </p>
      </div>
      <SessionStatusBadge isOpen={isOpen} />
    </div>

    <div className="mt-5 flex flex-col gap-2.5">
      <button
        type="button"
        onClick={onToggle}
        disabled={toggling}
        className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
          isOpen ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'
        }`}
      >
        {toggling ? (
          <>
            <Spinner className="h-4 w-4" />
            Traitement...
          </>
        ) : (
          <>
            <Icon name="power" className="h-4 w-4" />
            {isOpen ? 'Fermer la séance' : 'Ouvrir la séance'}
          </>
        )}
      </button>

      <button
        type="button"
        onClick={onExport}
        disabled={exporting}
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60"
      >
        {exporting ? (
          <>
            <Spinner className="h-4 w-4" />
            Génération...
          </>
        ) : (
          <>
            <Icon name="download" className="h-4 w-4" />
            Exporter en PDF
          </>
        )}
      </button>

      <button
        type="button"
        onClick={onDeleteRequest}
        className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
      >
        <Icon name="trash" className="h-4 w-4" />
        Supprimer la séance
      </button>
    </div>

    {feedback && (
      <StatusAlert type={feedback.type} className="mt-4" onClose={onDismissFeedback}>
        {feedback.text}
      </StatusAlert>
    )}

    <p className="mt-4 border-t border-gray-100 pt-4 text-xs leading-relaxed text-gray-500">
      Une seule séance peut être ouverte à la fois. Ouvrir celle-ci ferme automatiquement les autres.
    </p>
  </section>
);

export default SessionActionsCard;
