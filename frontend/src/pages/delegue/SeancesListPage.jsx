import React from 'react';
import PageHeader from '../../components/ui/PageHeader';
import Icon from '../../components/ui/Icon';
import SessionList from '../../components/delegue/SessionList';
import SessionCreateModal from '../../components/delegue/SessionCreateModal';
import { useSessionsPage } from '../../hooks/delegue/useSessionsPage';

/**
 * Page « Séances » de l'espace délégué.
 * Affiche uniquement la liste des séances et le point d'entrée de création.
 */
const SeancesListPage = () => {
  const {
    sessions,
    loading,
    error,
    retry,
    isCreateOpen,
    openCreateModal,
    closeCreateModal,
    createSession,
    handleCreated,
  } = useSessionsPage();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Séances"
        description="Créez vos séances, ouvrez-les pour recueillir les présences, puis consultez chaque fiche."
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            <Icon name="plus" className="h-4 w-4" />
            Nouvelle séance
          </button>
        }
      />

      <SessionList sessions={sessions} loading={loading} error={error} onRetry={retry} />

      {isCreateOpen && (
        <SessionCreateModal
          onSubmit={createSession}
          onSuccess={handleCreated}
          onClose={closeCreateModal}
        />
      )}
    </div>
  );
};

export default SeancesListPage;
