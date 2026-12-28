import React from 'react';
import Modal from '../ui/Modal';
import StatusAlert from '../ui/StatusAlert';
import Spinner from '../ui/Spinner';
import Icon from '../ui/Icon';
import { formatTableDate } from '../../utils/date';

/**
 * Confirmation de suppression d'une séance et de ses présences.
 * La suppression est définitive : l'export PDF est rappelé comme prérequis.
 */
const SessionDeleteModal = ({ session, deleting, error, onClose, onConfirm }) => (
  <Modal title="Supprimer la séance" onClose={onClose} busy={deleting}>
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
        <Icon name="alertTriangle" className="h-5 w-5" />
      </span>
      <div className="min-w-0 text-sm text-gray-700">
        <p>
          Voulez-vous vraiment supprimer la séance{' '}
          <span className="font-semibold text-gray-900">« {session.cours_name} »</span>
          {session.date ? (
            <span className="text-gray-500"> du {formatTableDate(session.date)}</span>
          ) : null}{' '}
          ?
        </p>
        <p className="mt-2 text-xs leading-relaxed text-gray-500">
          Cette action est irréversible. La séance et toutes les présences associées seront supprimées.
          Assurez-vous d&apos;avoir exporté le PDF avant de continuer.
        </p>
      </div>
    </div>

    {error && <StatusAlert type="error" className="mt-4">{error}</StatusAlert>}

    <div className="mt-6 flex justify-end gap-3">
      <button
        type="button"
        onClick={onClose}
        disabled={deleting}
        className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50"
      >
        Annuler
      </button>
      <button
        type="button"
        onClick={onConfirm}
        disabled={deleting}
        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:bg-red-300"
      >
        {deleting && <Spinner className="h-4 w-4" />}
        {deleting ? 'Suppression...' : 'Supprimer définitivement'}
      </button>
    </div>
  </Modal>
);

export default SessionDeleteModal;
