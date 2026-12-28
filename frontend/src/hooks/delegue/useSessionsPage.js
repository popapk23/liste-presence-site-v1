import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionManagement } from '../useSessionManagement';

/**
 * Logique de la page « Séances » côté délégué :
 * chargement de la liste, ouverture de la modale de création et redirection
 * vers la fiche de la séance nouvellement créée.
 */
export const useSessionsPage = () => {
  const { sessions, loading, error, getSessions, createSession } = useSessionManagement();
  const navigate = useNavigate();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  useEffect(() => {
    getSessions().catch(() => {});
  }, [getSessions]);

  const openCreateModal = useCallback(() => setIsCreateOpen(true), []);
  const closeCreateModal = useCallback(() => setIsCreateOpen(false), []);

  const retry = useCallback(() => {
    getSessions().catch(() => {});
  }, [getSessions]);

  /**
   * Après création : la fiche de la séance s'ouvre pour permettre de l'activer.
   * @param {{id: number|string}} created
   */
  const handleCreated = useCallback(
    (created) => {
      setIsCreateOpen(false);
      if (created?.id !== undefined && created?.id !== null) {
        navigate(`/delegue/seances/${created.id}`);
      } else {
        getSessions().catch(() => {});
      }
    },
    [getSessions, navigate]
  );

  return {
    sessions,
    loading,
    error,
    retry,
    isCreateOpen,
    openCreateModal,
    closeCreateModal,
    createSession,
    handleCreated,
  };
};
