import React from 'react';
import Icon from '../ui/Icon';
import Spinner from '../ui/Spinner';
import StatusAlert from '../ui/StatusAlert';
import { formatLongDate, formatTime } from '../../utils/date';

/**
 * Carte principale de la page « Présence » de l'élève.
 * Affiche un seul état à la fois : chargement, séance ouverte, séance fermée
 * ou aucune séance. Le bouton de confirmation est l'action unique et centrale.
 */
const PresenceStatusCard = ({
  checking,
  activeSession,
  isOpen,
  isConfirmed,
  confirmedEntry,
  confirming,
  feedback,
  error,
  onConfirm,
}) => {
  const errorMessage = feedback?.type === 'error' ? feedback.text : error;
  const successMessage = feedback?.type === 'success' ? feedback.text : null;

  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="px-5 py-8 text-center sm:px-8 sm:py-10">
        {checking ? (
          <div className="py-4">
            <Spinner className="mx-auto h-8 w-8 text-emerald-600" />
            <p className="mt-4 text-sm text-gray-500">Recherche de la séance en cours...</p>
          </div>
        ) : activeSession && isOpen ? (
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" />
              Séance en cours
            </span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              {activeSession.cours_name}
            </h2>
            <p className="mt-1 text-sm text-gray-500">{formatLongDate(activeSession.date)}</p>

            <div className="mt-8">
              {isConfirmed ? (
                <div
                  role="status"
                  className="mx-auto inline-flex max-w-full flex-col items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-6 py-5 text-emerald-800"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <Icon name="checkCircle" className="h-6 w-6" />
                  </span>
                  <p className="text-base font-semibold">Présence enregistrée</p>
                  <p className="text-sm text-emerald-700">
                    {successMessage ||
                      (confirmedEntry?.confirmation_time
                        ? `Confirmation enregistrée à ${formatTime(confirmedEntry.confirmation_time)}.`
                        : 'Votre présence est bien enregistrée pour cette séance.')}
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={confirming}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-8 py-4 text-base font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:bg-emerald-300 sm:w-auto"
                >
                  {confirming ? (
                    <>
                      <Spinner className="h-5 w-5" />
                      Confirmation...
                    </>
                  ) : (
                    <>
                      <Icon name="checkCircle" className="h-5 w-5" />
                      Confirmer ma présence
                    </>
                  )}
                </button>
              )}
            </div>
          </>
        ) : activeSession ? (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <Icon name="clock" className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-bold tracking-tight text-gray-900">
              {activeSession.cours_name}
            </h2>
            <p className="mt-1 text-sm text-gray-500">{formatLongDate(activeSession.date)}</p>
            <p className="mt-4 text-sm text-gray-500">
              La séance est fermée. En attente de son ouverture par le délégué...
            </p>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
              <Icon name="clock" className="h-6 w-6" />
            </div>
            <p className="mt-4 text-base font-semibold text-gray-900">
              Aucune séance ouverte pour le moment
            </p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
              Cette page se met à jour automatiquement dès que le délégué ouvre une séance.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-gray-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
              Actualisation automatique toutes les 15 s
            </p>
          </>
        )}

        {!checking && errorMessage && (
          <StatusAlert type="error" className="mx-auto mt-6 max-w-lg text-left">
            {errorMessage}
          </StatusAlert>
        )}
      </div>
    </section>
  );
};

export default PresenceStatusCard;
