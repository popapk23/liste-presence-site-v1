import React from 'react';
import Modal from '../ui/Modal';
import StatusAlert from '../ui/StatusAlert';
import Spinner from '../ui/Spinner';
import { useSessionCreateForm } from '../../hooks/delegue/useSessionCreateForm';

/**
 * Modale de création d'une séance.
 * La séance est créée fermée ; son ouverture se fait ensuite depuis sa fiche.
 */
const SessionCreateModal = ({ onSubmit, onSuccess, onClose }) => {
  const { values, error, saving, handleChange, handleSubmit, handleClose } = useSessionCreateForm({
    onSubmit,
    onSuccess,
    onClose,
  });

  return (
    <Modal
      title="Nouvelle séance"
      subtitle="La séance sera créée fermée, puis vous pourrez l'ouvrir depuis sa fiche."
      onClose={handleClose}
      busy={saving}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="session-cours-name" className="mb-1 block text-sm font-medium text-gray-700">
            Titre du cours
          </label>
          <input
            id="session-cours-name"
            name="cours_name"
            type="text"
            value={values.cours_name}
            onChange={handleChange}
            placeholder="ex : Algorithmique L1"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            required
            autoFocus
          />
        </div>

        <div>
          <label htmlFor="session-date" className="mb-1 block text-sm font-medium text-gray-700">
            Date
          </label>
          <input
            id="session-date"
            name="date"
            type="date"
            value={values.date}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            required
          />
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
            {saving ? 'Création...' : 'Créer la séance'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default SessionCreateModal;
