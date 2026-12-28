import React from 'react';
import Modal from '../ui/Modal';
import StatusAlert from '../ui/StatusAlert';
import Spinner from '../ui/Spinner';
import RoleBadge from '../ui/RoleBadge';
import { useUserEditForm } from '../../hooks/delegue/useUserEditForm';

const INPUT_CLASS =
  'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20';

/**
 * Modale de modification d'un utilisateur (identifiant et/ou mot de passe).
 */
const UserEditModal = ({ user, onSubmit, onClose }) => {
  const {
    username,
    password,
    error,
    saving,
    handleUsernameChange,
    handlePasswordChange,
    handleSubmit,
    handleClose,
  } = useUserEditForm({ user, onSubmit, onClose });

  if (!user) return null;

  return (
    <Modal
      title="Modifier l'utilisateur"
      subtitle={
        <span className="mt-1 inline-flex items-center gap-2">
          {user.username}
          <RoleBadge role={user.role} />
        </span>
      }
      onClose={handleClose}
      busy={saving}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="edit-username" className="mb-1 block text-sm font-medium text-gray-700">
            Identifiant
          </label>
          <input
            id="edit-username"
            type="text"
            value={username}
            onChange={handleUsernameChange}
            className={INPUT_CLASS}
            autoComplete="off"
            required
            autoFocus
          />
        </div>

        <div>
          <label htmlFor="edit-password" className="mb-1 block text-sm font-medium text-gray-700">
            Nouveau mot de passe
          </label>
          <input
            id="edit-password"
            type="password"
            value={password}
            onChange={handlePasswordChange}
            placeholder="••••••••"
            className={INPUT_CLASS}
            autoComplete="new-password"
          />
          <p className="mt-1 text-xs text-gray-500">
            Laissez vide pour conserver le mot de passe actuel.
          </p>
        </div>

        {error && <StatusAlert type="error">{error}</StatusAlert>}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:bg-indigo-300"
          >
            {saving && <Spinner className="h-4 w-4" />}
            {saving ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default UserEditModal;
