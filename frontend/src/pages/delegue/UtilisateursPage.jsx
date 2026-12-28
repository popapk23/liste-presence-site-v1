import React from 'react';
import PageHeader from '../../components/ui/PageHeader';
import StatusAlert from '../../components/ui/StatusAlert';
import Icon from '../../components/ui/Icon';
import UserTable from '../../components/delegue/UserTable';
import UserCreateModal from '../../components/delegue/UserCreateModal';
import UserImportModal from '../../components/delegue/UserImportModal';
import UserEditModal from '../../components/delegue/UserEditModal';
import UserDeleteModal from '../../components/delegue/UserDeleteModal';
import { useUsersPage } from '../../hooks/delegue/useUsersPage';

/**
 * Page « Utilisateurs » de l'espace délégué.
 * La liste est séparée des formulaires : ajout et import s'ouvrent à la demande.
 */
const UtilisateursPage = () => {
  const {
    pagination,
    filteredCount,
    loading,
    error,
    retry,
    searchTerm,
    handleSearchChange,
    goToPreviousPage,
    goToNextPage,
    status,
    dismissStatus,
    isCreateOpen,
    openCreateModal,
    closeCreateModal,
    createUser,
    handleCreated,
    isImportOpen,
    openImportModal,
    closeImportModal,
    importUsers,
    handleImported,
    editTarget,
    openEditModal,
    closeEditModal,
    handleUpdateSubmit,
    deleteTarget,
    openDeleteModal,
    closeDeleteModal,
    deleting,
    deleteError,
    handleDeleteConfirm,
  } = useUsersPage();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Utilisateurs"
        description="Gérez les comptes des élèves et des délégués : ajout individuel, import massif, modification ou suppression."
        actions={
          <>
            <button
              type="button"
              onClick={openImportModal}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <Icon name="upload" className="h-4 w-4" />
              Importer
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
            >
              <Icon name="plus" className="h-4 w-4" />
              Ajouter un utilisateur
            </button>
          </>
        }
      />

      {status && (
        <StatusAlert type={status.type} onClose={dismissStatus}>
          {status.text}
        </StatusAlert>
      )}

      <UserTable
        users={pagination.items}
        filteredCount={filteredCount}
        searchTerm={searchTerm}
        onSearchChange={handleSearchChange}
        loading={loading}
        error={error}
        onRetry={retry}
        pagination={pagination}
        onPreviousPage={goToPreviousPage}
        onNextPage={goToNextPage}
        onEdit={openEditModal}
        onDelete={openDeleteModal}
      />

      {isCreateOpen && (
        <UserCreateModal
          onSubmit={createUser}
          onSuccess={handleCreated}
          onClose={closeCreateModal}
        />
      )}

      {isImportOpen && (
        <UserImportModal
          onSubmit={importUsers}
          onSuccess={handleImported}
          onClose={closeImportModal}
        />
      )}

      {editTarget && (
        <UserEditModal
          key={editTarget.id}
          user={editTarget}
          onSubmit={handleUpdateSubmit}
          onClose={closeEditModal}
        />
      )}

      {deleteTarget && (
        <UserDeleteModal
          user={deleteTarget}
          deleting={deleting}
          error={deleteError}
          onClose={closeDeleteModal}
          onConfirm={handleDeleteConfirm}
        />
      )}
    </div>
  );
};

export default UtilisateursPage;
