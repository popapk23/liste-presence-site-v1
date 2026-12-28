import React from 'react';
import Modal from '../ui/Modal';
import StatusAlert from '../ui/StatusAlert';
import Spinner from '../ui/Spinner';
import { useUserCreateForm } from '../../hooks/delegue/useUserCreateForm';

const INPUT_CLASS =
  'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20';

/**
 * Modale de création individuelle d'un utilisateur (élève ou délégué).
 * L'import massif dispose de sa propre modale.
 */
const UserCreateModal = ({ onSubmit, onSuccess, onClose }) => {
  const { formData, error, saving, handleChange, handleSubmit, handleClose } = useUserCreateForm({
    onSubmit,
    onSuccess,
    onClose,
  });

  return (
    <Modal
      title="Ajouter un utilisateur"
      subtitle="Créez un compte élève ou délégué avec ses identifiants de connexion."
      onClose={handleClose}
      busy={saving}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="create-username" className="mb-1 block text-sm font-medium text-gray-700">
            Identifiant
          </label>
          <input
            id="create-username"
            name="username"
            type="text"
            value={formData.username}
            onChange={handleChange}
            placeholder="ex : eleve01"
            className={INPUT_CLASS}
            autoComplete="off"
            required
            autoFocus
          />
        </div>

        <div>
          <label htmlFor="create-password" className="mb-1 block text-sm font-medium text-gray-700">
            Mot de passe
          </label>
          <input
            id="create-password"
            name="password"
            type="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="••••••••"
            className={INPUT_CLASS}
            autoComplete="new-password"
            required
          />
        </div>

        <div>
          <label htmlFor="create-role" className="mb-1 block text-sm font-medium text-gray-700">
            Rôle
          </label>
          <select
            id="create-role"
            name="role"
            value={formData.role}
            onChange={handleChange}
            className={INPUT_CLASS}
            required
          >
            <option value="eleve">Élève</option>
            <option value="delegue">Délégué</option>
          </select>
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
            {saving ? 'Ajout...' : 'Ajouter l\'utilisateur'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default UserCreateModal;
