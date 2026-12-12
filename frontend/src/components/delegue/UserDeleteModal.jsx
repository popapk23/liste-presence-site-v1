import React, { useState } from 'react';

/**
 * Modale de Confirmation de Suppression
 * Demande confirmation au délégué (admin) avant la suppression d'un utilisateur.
 * DELETE /api/users/:id — les présences liées seront également supprimées.
 */
const UserDeleteModal = ({ user, onClose, onConfirm }) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);

  if (!user) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* En-tête */}
        <div className="px-6 py-4 bg-red-600 text-white flex items-center gap-3">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h3 className="text-lg font-semibold">Supprimer l'utilisateur</h3>
        </div>

        {/* Corps */}
        <div className="p-6">
          <p className="text-sm text-gray-700">
            Voulez-vous vraiment supprimer le compte{' '}
            <span className="font-semibold text-gray-900">{user.username}</span>{' '}
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
              {user.role === 'delegue' ? 'Délégué' : 'Élève'}
            </span>{' '}?
          </p>
          <p className="mt-2 text-xs text-gray-500">
            Cette action est irréversible. Les présences confirmées pour cet utilisateur seront également supprimées.
          </p>

          {error && (
            <div className="mt-4 p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
              disabled={deleting}
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleConfirm}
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
  );
};

export default UserDeleteModal;
