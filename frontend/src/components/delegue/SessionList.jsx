import React from 'react';
import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';
import Spinner from '../ui/Spinner';
import StatusAlert from '../ui/StatusAlert';
import SessionStatusBadge from '../ui/SessionStatusBadge';
import { isSessionOpen } from '../../utils/presence';
import { formatTableDate } from '../../utils/date';

/**
 * Liste des séances côté délégué.
 * Chaque ligne est un lien vers la fiche dédiée (actions et présences incluses).
 */
const SessionList = ({ sessions, loading, error, onRetry }) => {
  if (loading && sessions.length === 0) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-14 text-sm text-gray-500">
        <Spinner className="h-5 w-5 text-indigo-600" />
        Chargement des séances...
      </div>
    );
  }

  if (error && sessions.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <StatusAlert type="error" className="mb-4">{error}</StatusAlert>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          <Icon name="refresh" className="h-4 w-4" />
          Réessayer
        </button>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white px-6 py-14 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
          <Icon name="calendar" className="h-6 w-6" />
        </div>
        <p className="mt-4 text-sm font-medium text-gray-900">Aucune séance pour le moment</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
          Créez votre première séance avec le bouton « Nouvelle séance ».
        </p>
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3 sm:px-6">
        <h2 className="text-sm font-semibold text-gray-700">Toutes les séances</h2>
        <span className="text-xs text-gray-500">
          {sessions.length} séance{sessions.length > 1 ? 's' : ''}
        </span>
      </div>

      <ul className="divide-y divide-gray-100">
        {sessions.map((session) => (
          <li key={session.id}>
            <Link
              to={`/delegue/seances/${session.id}`}
              aria-label={`Ouvrir la fiche de la séance ${session.cours_name}`}
              className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-gray-50 sm:px-6"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-gray-900">{session.cours_name}</p>
                  <SessionStatusBadge isOpen={isSessionOpen(session)} />
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                  <Icon name="calendar" className="h-3.5 w-3.5" />
                  {formatTableDate(session.date)}
                </p>
              </div>
              <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-gray-400" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default SessionList;
