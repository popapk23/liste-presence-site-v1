import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionManagement } from '../useSessionManagement';
import { pdfService } from '../../services/pdf.service';
import { getApiErrorMessage } from '../../utils/apiError';
import { isSessionOpen } from '../../utils/presence';

/**
 * Logique de la fiche d'une séance :
 * chargement, ouverture/fermeture, export PDF et suppression.
 * @param {string|number} sessionId
 */
export const useSessionDetail = (sessionId) => {
  const { sessions, getSessions, toggleSession, deleteSession } = useSessionManagement();
  const navigate = useNavigate();

  const [initialLoading, setInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        await getSessions();
        if (!cancelled) setLoadError(null);
      } catch (err) {
        if (!cancelled) setLoadError(err.message || 'Erreur lors du chargement de la séance');
      } finally {
        if (!cancelled) setInitialLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [getSessions, sessionId]);

  const session = useMemo(
    () => sessions.find((item) => String(item.id) === String(sessionId)) || null,
    [sessions, sessionId]
  );
  const isOpen = isSessionOpen(session);

  const retry = useCallback(async () => {
    setInitialLoading(true);
    setLoadError(null);
    try {
      await getSessions();
    } catch (err) {
      setLoadError(err.message || 'Erreur lors du chargement de la séance');
    } finally {
      setInitialLoading(false);
    }
  }, [getSessions]);

  const dismissFeedback = useCallback(() => setFeedback(null), []);

  const handleToggle = useCallback(async () => {
    if (!session || toggling) return;
    setToggling(true);
    setFeedback(null);
    try {
      const result = await toggleSession(session.id);
      const nowOpen = result?.isActive ?? !isOpen;
      setFeedback({
        type: 'success',
        text: nowOpen
          ? `Séance « ${session.cours_name} » ouverte : les élèves peuvent confirmer leur présence.`
          : `Séance « ${session.cours_name} » fermée : les confirmations sont bloquées.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Erreur lors du changement d\'état de la séance.',
      });
    } finally {
      setToggling(false);
    }
  }, [session, toggling, toggleSession, isOpen]);

  const handleExport = useCallback(async () => {
    if (!session || exporting) return;
    setExporting(true);
    setFeedback(null);
    try {
      const safeName =
        (session.cours_name || 'seance')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 50) || 'seance';
      await pdfService.downloadPresencePDF(
        session.id,
        `liste-presence-${safeName}-${session.id}.pdf`
      );
      setFeedback({
        type: 'success',
        text: `Export PDF de « ${session.cours_name} » téléchargé.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Erreur lors de l\'export PDF.'),
      });
    } finally {
      setExporting(false);
    }
  }, [session, exporting]);

  const openDeleteModal = useCallback(() => {
    setDeleteError(null);
    setDeleteModalOpen(true);
  }, []);

  const closeDeleteModal = useCallback(() => {
    if (!deleting) setDeleteModalOpen(false);
  }, [deleting]);

  const handleDeleteConfirm = useCallback(async () => {
    if (!session || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteSession(session.id);
      navigate('/delegue/seances', { replace: true });
    } catch (err) {
      setDeleteError(err.message || 'Erreur lors de la suppression de la séance.');
    } finally {
      setDeleting(false);
    }
  }, [session, deleting, deleteSession, navigate]);

  return {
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
  };
};
