import React, { useState, useEffect, useMemo, memo } from 'react';
import UserEditModal from './UserEditModal';
import UserDeleteModal from './UserDeleteModal';

/**
 * Ligne de tableau d'utilisateur optimisée
 */
const UserRow = memo(({ user, editTargetId, onEdit, onDelete, loading, roleBadge }) => {
  return (
    <tr className={`transition-colors ${editTargetId === user.id ? 'bg-indigo-50/50' : 'hover:bg-gray-50'}`}>
      <td className="px-6 py-3 font-medium text-gray-900">{user.username}</td>
      <td className="px-6 py-3">{roleBadge(user.role)}</td>
      <td className="px-6 py-3 text-gray-600">
        {user.created_at
          ? new Date(user.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
          : '—'}
      </td>
      <td className="px-6 py-3 text-right">
        <div className="flex justify-end gap-2">
          <button
            onClick={() => onEdit(user)}
            disabled={loading}
            title="Modifier"
            className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 transition-colors disabled:opacity-50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            onClick={() => onDelete(user)}
            disabled={loading}
            title="Supprimer"
            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </td>
    </tr>
  );
});

UserRow.displayName = 'UserRow';

/**
 * Composant Table des Utilisateurs
 * Affiche la liste des utilisateurs (username, rôle, date de création)
 * avec actions Modifier et Supprimer pour le délégué (admin).
 * Reçoit le contrôleur useUserManagement partagé en prop.
 */
const UserTable = memo(({ controller }) => {
  const { users, loading, error, getUsers, updateUser, deleteUser } = controller || {};
  const [searchTerm, setSearchTerm] = useState('');
  const [editTarget, setEditTarget] = useState(null);   // utilisateur en cours de modification
  const [deleteTarget, setDeleteTarget] = useState(null); // utilisateur à supprimer
  const [status, setStatus] = useState(null);           // { type: 'success'|'error', text }

  // État pour la pagination
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 20;

  useEffect(() => {
    getUsers();
  }, [getUsers]);

  const filteredUsers = useMemo(() => {
    return (users || []).filter((u) =>
      (u.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.role || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [users, searchTerm]);

  // Calculs de pagination
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * usersPerPage;
    return filteredUsers.slice(startIndex, startIndex + usersPerPage);
  }, [filteredUsers, currentPage]);

  // Reset page when searching
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const roleBadge = (role) => {
    if (role === 'delegue') {
      return <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">Délégué</span>;
    }
    return <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Élève</span>;
  };

  const handleEditSubmit = async (payload) => {
    const updated = await updateUser(editTarget.id, payload);
    setEditTarget(null);
    setStatus({ type: 'success', text: `Utilisateur « ${updated?.username} » modifié avec succès.` });
  };

  const handleDeleteConfirm = async () => {
    const name = deleteTarget.username;
    await deleteUser(deleteTarget.id);
    setDeleteTarget(null);
    setStatus({ type: 'success', text: `Utilisateur « ${name} » supprimé avec succès.` });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-4 border-b border-gray-200 flex justify-between items-center gap-4">
        <h2 className="text-lg font-semibold text-gray-800">Liste des Utilisateurs</h2>
        <div className="relative">
          <input
            type="text"
            placeholder="Rechercher un utilisateur..."
            className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-64"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 absolute left-3 top-2.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {/* Retour d'information (modification / suppression) */}
      {status && (
        <div className={`px-4 py-3 text-sm border-b ${
          status.type === 'success'
            ? 'text-green-700 bg-green-50 border-green-200'
            : 'text-red-600 bg-red-50 border-red-200'
        } flex justify-between items-center`}>
          <span>{status.text}</span>
          <button
            onClick={() => setStatus(null)}
            className="text-gray-400 hover:text-gray-600"
            aria-label="Masquer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600 font-medium border-b">
            <tr>
              <th className="px-6 py-3">Identifiant</th>
              <th className="px-6 py-3">Rôle</th>
              <th className="px-6 py-3">Créé le</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && paginatedUsers.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-10 text-center text-gray-500">Chargement des utilisateurs...</td>
              </tr>
            ) : error && paginatedUsers.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-10 text-center text-red-500">{error}</td>
              </tr>
            ) : paginatedUsers.length > 0 ? (
              paginatedUsers.map((user) => (
                <UserRow
                  key={user.id || user.username}
                  user={user}
                  editTargetId={editTarget?.id}
                  onEdit={setEditTarget}
                  onDelete={setDeleteTarget}
                  loading={loading}
                  roleBadge={roleBadge}
                />
              ))
            ) : (
              <tr>
                <td colSpan="4" className="px-6 py-10 text-center text-gray-500">
                  {searchTerm ? 'Aucun utilisateur trouvé' : 'Aucun utilisateur enregistré'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
          <span className="text-xs text-gray-500">
            Page {currentPage} sur {totalPages} ({filteredUsers.length} utilisateurs)
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Précédent
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Suivant
            </button>
          </div>
        </div>
      )}

      {/* Modales */}
      <UserEditModal
        user={editTarget}
        onClose={() => setEditTarget(null)}
        onSubmit={handleEditSubmit}
      />
      <UserDeleteModal
        user={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
});

UserTable.displayName = 'UserTable';

export default UserTable;
