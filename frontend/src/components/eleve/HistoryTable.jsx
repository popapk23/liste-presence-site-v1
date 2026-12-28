import React from 'react';
import Icon from '../ui/Icon';
import Spinner from '../ui/Spinner';
import StatusAlert from '../ui/StatusAlert';
import { formatDateTime, formatTableDate } from '../../utils/date';

/**
 * Historique des présences de l'élève (tableau en lecture seule).
 */
const HistoryTable = ({ history, loading, refreshing, error, onRefresh }) => (
  <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
    <div className="flex items-center justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6">
      <div>
        <h2 className="text-base font-semibold text-gray-900">Mes présences</h2>
        <p className="mt-0.5 text-xs text-gray-500">
          {history.length} présence{history.length > 1 ? 's' : ''} enregistrée{history.length > 1 ? 's' : ''}
        </p>
      </div>
      <button
        type="button"
        onClick={onRefresh}
        disabled={refreshing || loading}
        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50"
      >
        <Icon name="refresh" className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
        Rafraîchir
      </button>
    </div>

    {loading && history.length === 0 ? (
      <div className="flex items-center justify-center gap-2 px-6 py-14 text-sm text-gray-500">
        <Spinner className="h-5 w-5 text-emerald-600" />
        Chargement de l&apos;historique...
      </div>
    ) : error && history.length === 0 ? (
      <div className="p-5 sm:p-6">
        <StatusAlert type="error" className="mb-4">{error}</StatusAlert>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          <Icon name="refresh" className="h-4 w-4" />
          Réessayer
        </button>
      </div>
    ) : history.length === 0 ? (
      <div className="px-6 py-14 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
          <Icon name="clock" className="h-6 w-6" />
        </div>
        <p className="mt-4 text-sm font-medium text-gray-900">Aucune présence enregistrée</p>
        <p className="mt-1 text-sm text-gray-500">
          Vos confirmations de présence apparaîtront ici.
        </p>
      </div>
    ) : (
      <>
        {error && <StatusAlert type="error" className="m-4">{error}</StatusAlert>}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 font-semibold sm:px-6">Cours</th>
                <th className="px-4 py-3 font-semibold sm:px-6">Date</th>
                <th className="px-4 py-3 font-semibold sm:px-6">Confirmé le</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {history.map((entry) => (
                <tr key={`${entry.id}-${entry.date}`} className="transition-colors hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900 sm:px-6">
                    {entry.cours_name || '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-600 sm:px-6">
                    {formatTableDate(entry.date)}
                  </td>
                  <td className="px-4 py-3 text-gray-600 sm:px-6">
                    {formatDateTime(entry.confirmation_time)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    )}
  </section>
);

export default HistoryTable;
