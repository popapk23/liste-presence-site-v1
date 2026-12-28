import { useCallback, useEffect, useMemo, useState } from 'react';
import { useUserManagement } from '../useUserManagement';
import { paginate } from '../../utils/pagination';

const USERS_PER_PAGE = 20;

/**
 * Logique de la page « Utilisateurs » côté délégué :
 * chargement, recherche, pagination, modales et retours d'information.
 */
export const useUsersPage = () => {
  const { users, loading, error, getUsers, createUser, updateUser, deleteUser, importUsers } =
    useUserManagement();

  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [status, setStatus] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  useEffect(() => {
    getUsers().catch(() => {});
  }, [getUsers]);

  const filteredUsers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return users || [];
    return (users || []).filter(
      (user) =>
        (user.username || '').toLowerCase().includes(term) ||
        (user.role || '').toLowerCase().includes(term)
    );
  }, [users, searchTerm]);

  const pagination = useMemo(
    () => paginate(filteredUsers, currentPage, USERS_PER_PAGE),
    [filteredUsers, currentPage]
  );

  const handleSearchChange = useCallback((value) => {
    setSearchTerm(value);
    setCurrentPage(1);
  }, []);

  const goToPreviousPage = useCallback(() => {
    setCurrentPage(Math.max(1, pagination.page - 1));
  }, [pagination.page]);

  const goToNextPage = useCallback(() => {
    setCurrentPage(Math.min(pagination.totalPages, pagination.page + 1));
  }, [pagination.page, pagination.totalPages]);

  const retry = useCallback(() => {
    getUsers().catch(() => {});
  }, [getUsers]);

  const dismissStatus = useCallback(() => setStatus(null), []);

  const openCreateModal = useCallback(() => {
    setStatus(null);
    setIsCreateOpen(true);
  }, []);
  const closeCreateModal = useCallback(() => setIsCreateOpen(false), []);
  const handleCreated = useCallback((created) => {
    setIsCreateOpen(false);
    setStatus({
      type: 'success',
      text: `Utilisateur « ${created?.username} » ajouté avec succès.`,
    });
  }, []);

  const openImportModal = useCallback(() => {
    setStatus(null);
    setIsImportOpen(true);
  }, []);
  const closeImportModal = useCallback(() => setIsImportOpen(false), []);
  const handleImported = useCallback((result) => {
    setIsImportOpen(false);
    setStatus({
      type: 'success',
      text: result?.message || 'Importation réussie.',
    });
  }, []);

  const openEditModal = useCallback((user) => {
    setStatus(null);
    setEditTarget(user);
  }, []);
  const closeEditModal = useCallback(() => setEditTarget(null), []);
  const handleUpdateSubmit = useCallback(
    async (payload) => {
      const updated = await updateUser(editTarget.id, payload);
      setEditTarget(null);
      setStatus({
        type: 'success',
        text: `Utilisateur « ${updated?.username || editTarget.username} » modifié avec succès.`,
      });
      return updated;
    },
    [editTarget, updateUser]
  );

  const openDeleteModal = useCallback((user) => {
    setDeleteError(null);
    setDeleteTarget(user);
  }, []);
  const closeDeleteModal = useCallback(() => {
    if (!deleting) setDeleteTarget(null);
  }, [deleting]);
  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteUser(deleteTarget.id);
      setStatus({
        type: 'success',
        text: `Utilisateur « ${deleteTarget.username} » supprimé avec succès.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(err.message || 'Erreur lors de la suppression de l\'utilisateur.');
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, deleting, deleteUser]);

  return {
    users,
    filteredCount: filteredUsers.length,
    pagination,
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
  };
};
