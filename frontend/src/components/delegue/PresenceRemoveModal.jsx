import React from 'react';
import Modal from '../ui/Modal';
import StatusAlert from '../ui/StatusAlert';
import Spinner from '../ui/Spinner';
import Icon from '../ui/Icon';

/**
 * Confirmation du retrait d'une présence confirmée.
 * Permet au délégué d'annuler une confirmation frauduleuse (un élève ayant
 * validé la présence d'un camarade absent).
 */
const PresenceRemoveModal = ({ presence, removing, error, onClose, onConfirm }) => {
  if (!presence) return null;

  return (
    <Modal title="Retirer la présence" onClose={onClose} busy={removing}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
          <Icon name="alertTriangle" className="h-5 w-5" />
        </span>
        <div className="min-w-0 text-sm text-gray-700">
          <p>
            Voulez-vous vraiment retirer la présence de{' '}
            <span className="font-semibold text-gray-900">{presence.username}</span> ?
          </p>
          <p className="mt-2 text-xs leading-relaxed text-gray-500">
            Cette action supprime sa confirmation pour cette séance. L&apos;élève pourra de nouveau
            confirmer sa présence tant que la séance est ouverte.
          </p>
        </div>
      </div>

      {error && <StatusAlert type="error" className="mt-4">{error}</StatusAlert>}

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={removing}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50"
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={removing}
          className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:bg-red-300"
        >
          {removing && <Spinner className="h-4 w-4" />}
          {removing ? 'Retrait...' : 'Retirer la présence'}
        </button>
      </div>
    </Modal>
  );
};

export default PresenceRemoveModal;
