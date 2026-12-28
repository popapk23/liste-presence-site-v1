import React from 'react';
import Modal from '../ui/Modal';
import StatusAlert from '../ui/StatusAlert';
import Spinner from '../ui/Spinner';
import Icon from '../ui/Icon';
import { useUserImportForm } from '../../hooks/delegue/useUserImportForm';

/**
 * Modale d'importation massive d'utilisateurs depuis un fichier CSV ou JSON.
 */
const UserImportModal = ({ onSubmit, onSuccess, onClose }) => {
  const { file, error, importing, handleFileChange, handleSubmit, handleClose } =
    useUserImportForm({ onSubmit, onSuccess, onClose });

  return (
    <Modal
      title="Importer des utilisateurs"
      subtitle="Créez plusieurs comptes à partir d'un fichier CSV ou JSON."
      onClose={handleClose}
      busy={importing}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/60 px-4 py-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <Icon name="upload" className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm text-gray-600">Sélectionnez un fichier CSV ou JSON</p>
          <p className="mt-1 text-xs leading-relaxed text-gray-500">
            Colonnes attendues : <code className="rounded bg-gray-100 px-1">username</code>,{' '}
            <code className="rounded bg-gray-100 px-1">password</code>,{' '}
            <code className="rounded bg-gray-100 px-1">role</code> (eleve ou delegue).
          </p>

          <input
            type="file"
            id="user-import-file"
            accept=".csv,.json"
            onChange={handleFileChange}
            className="sr-only"
          />
          <label
            htmlFor="user-import-file"
            className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200 transition-colors hover:bg-indigo-50"
          >
            <Icon name="fileText" className="h-4 w-4" />
            {file ? 'Changer de fichier' : 'Sélectionner un fichier'}
          </label>

          {file && (
            <p className="mt-3 truncate text-xs font-medium text-indigo-700">{file.name}</p>
          )}
        </div>

        {error && <StatusAlert type="error">{error}</StatusAlert>}

        <div className="flex justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={handleClose}
            disabled={importing}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={importing || !file}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:bg-indigo-300"
          >
            {importing && <Spinner className="h-4 w-4" />}
            {importing ? 'Importation...' : 'Lancer l\'importation'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default UserImportModal;
