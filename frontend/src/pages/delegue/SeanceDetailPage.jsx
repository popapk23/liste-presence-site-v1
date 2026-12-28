import React from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import StatusAlert from '../../components/ui/StatusAlert';
import PageHeader from '../../components/ui/PageHeader';
import SessionActionsCard from '../../components/delegue/SessionActionsCard';
import SessionPresencePanel from '../../components/delegue/SessionPresencePanel';
import SessionDeleteModal from '../../components/delegue/SessionDeleteModal';
import { useSessionDetail } from '../../hooks/delegue/useSessionDetail';
import { formatLongDate } from '../../utils/date';

/**
 * Fiche détaillée d'une séance :
 * ouverture/fermeture, présences actualisées en direct, export PDF et suppression.
 */
const SeanceDetailPage = () => {
  const { sessionId } = useParams();
  const {
    session,
    isOpen,
    initialLoading,
    loadError,
    retry,
    feedback,
    dismissFeedback,
    toggling,
    exporting,
    deleteModalOpen,
    deleting,
    deleteError,
    handleToggle,
    handleExport,
    openDeleteModal,
    closeDeleteModal,
    handleDeleteConfirm,
  } = useSessionDetail(sessionId);

  return (
    <div className="space-y-6">
      <Link
        to="/delegue/seances"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-gray-900"
      >
        <Icon name="arrowLeft" className="h-4 w-4" />
        Toutes les séances
      </Link>

      {initialLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-16 text-sm text-gray-500">
          <Spinner className="h-5 w-5 text-indigo-600" />
          Chargement de la séance...
        </div>
      ) : loadError && !session ? (
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <StatusAlert type="error" className="mb-4">{loadError}</StatusAlert>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            <Icon name="refresh" className="h-4 w-4" />
            Réessayer
          </button>
        </div>
      ) : !session ? (
        <div className="rounded-xl border border-gray-200 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
            <Icon name="calendar" className="h-6 w-6" />
          </div>
          <p className="mt-4 text-sm font-medium text-gray-900">Séance introuvable</p>
          <p className="mt-1 text-sm text-gray-500">
            Cette séance n&apos;existe pas ou a été supprimée.
          </p>
          <Link
            to="/delegue/seances"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            <Icon name="arrowLeft" className="h-4 w-4" />
            Retour aux séances
          </Link>
        </div>
      ) : (
        <>
          <PageHeader
            title={session.cours_name}
            description={`Séance du ${formatLongDate(session.date)}`}
          />

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <SessionActionsCard
                isOpen={isOpen}
                toggling={toggling}
                exporting={exporting}
                feedback={feedback}
                onToggle={handleToggle}
                onExport={handleExport}
                onDeleteRequest={openDeleteModal}
                onDismissFeedback={dismissFeedback}
              />
            </div>
            <div className="lg:col-span-2">
              <SessionPresencePanel key={session.id} sessionId={session.id} />
            </div>
          </div>

          {deleteModalOpen && (
            <SessionDeleteModal
              session={session}
              deleting={deleting}
              error={deleteError}
              onClose={closeDeleteModal}
              onConfirm={handleDeleteConfirm}
            />
          )}
        </>
      )}
    </div>
  );
};

export default SeanceDetailPage;
