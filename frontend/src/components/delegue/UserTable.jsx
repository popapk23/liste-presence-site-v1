import React from 'react';
import Icon from '../ui/Icon';
import Spinner from '../ui/Spinner';
import UserTableRow from './UserTableRow';

/**
 * Tableau des utilisateurs (composant d'affichage).
 * La recherche, la pagination et les modales sont pilotées par useUsersPage.
 */
const UserTable = ({
  users,
  filteredCount,
  searchTerm,
  onSearchChange,
  loading,
  error,
  onRetry,
  pagination,
  onPreviousPage,
  onNextPage,
  onEdit,
  onDelete,
}) => (
  <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
    <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
      <div>
        <h2 className="text-base font-semibold text-gray-900">Liste des utilisateurs</h2>
        <p className="mt-0.5 text-xs text-gray-500">
          {filteredCount} utilisateur{filteredCount > 1 ? 's' : ''}
          {searchTerm ? ' trouvé(s)' : ''}
        </p>
      </div>

      <div className="relative w-full sm:w-72">
        <Icon
          name="search"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
        />
        <input
          type="search"
          value={searchTerm}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Rechercher un utilisateur..."
          aria-label="Rechercher un utilisateur"
          className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
    </div>

    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
          <tr>
            <th className="px-4 py-3 font-semibold sm:px-6">Identifiant</th>
            <th className="px-4 py-3 font-semibold sm:px-6">Rôle</th>
            <th className="hidden px-4 py-3 font-semibold sm:table-cell sm:px-6">Créé le</th>
            <th className="px-4 py-3 text-right font-semibold sm:px-6">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {loading && users.length === 0 ? (
            <tr>
              <td colSpan="4" className="px-6 py-12 text-center text-gray-500">
                <span className="inline-flex items-center gap-2">
                  <Spinner className="h-5 w-5 text-indigo-600" />
                  Chargement des utilisateurs...
                </span>
              </td>
            </tr>
          ) : error && users.length === 0 ? (
            <tr>
              <td colSpan="4" className="px-6 py-10 text-center">
                <p className="text-sm text-red-600">{error}</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  <Icon name="refresh" className="h-4 w-4" />
                  Réessayer
                </button>
              </td>
            </tr>
          ) : users.length > 0 ? (
            users.map((user) => (
              <UserTableRow
                key={user.id || user.username}
                user={user}
                disabled={loading}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))
          ) : (
            <tr>
              <td colSpan="4" className="px-6 py-12 text-center text-sm text-gray-500">
                {searchTerm
                  ? 'Aucun utilisateur trouvé pour cette recherche.'
                  : 'Aucun utilisateur enregistré pour le moment.'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>

    {pagination.totalPages > 1 && (
      <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/60 px-4 py-3 sm:px-6">
        <span className="text-xs text-gray-500">
          Page {pagination.page} sur {pagination.totalPages} ({pagination.totalItems} utilisateurs)
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onPreviousPage}
            disabled={!pagination.hasPrevious}
            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Précédent
          </button>
          <button
            type="button"
            onClick={onNextPage}
            disabled={!pagination.hasNext}
            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Suivant
          </button>
        </div>
      </div>
    )}
  </section>
);

export default UserTable;
