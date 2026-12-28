import { useCallback, useEffect, useRef, useState } from 'react';
import { presenceService } from '../../services/presence.service';
import { getApiErrorMessage } from '../../utils/apiError';

/**
 * Charge les présences d'une séance et les rafraîchit automatiquement.
 * Le polling est suspendu quand l'onglet est masqué pour limiter les requêtes.
 * Expose aussi le retrait d'une présence confirmée (anti-fraude), avec
 * confirmation via une modale dédiée.
 * @param {string|number} sessionId - Identifiant de la séance.
 * @param {number} [intervalMs=5000] - Intervalle de rafraîchissement en millisecondes.
 */
export const useSessionPresences = (sessionId, intervalMs = 5000) => {
  const [presences, setPresences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const requestIdRef = useRef(0);

  const load = useCallback(
    async ({ manual = false } = {}) => {
      if (sessionId === null || sessionId === undefined) return;
      const requestId = ++requestIdRef.current;

      try {
        const data = await presenceService.listBySession(sessionId);
        if (requestId === requestIdRef.current) {
          setPresences(data || []);
          setError(null);
          setLastUpdated(new Date().toISOString());
        }
      } catch (err) {
        if (requestId === requestIdRef.current) {
          setError(getApiErrorMessage(err, 'Erreur lors de la récupération des présences'));
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          if (manual) setRefreshing(false);
        }
      }
    },
    [sessionId]
  );

  useEffect(() => {
    // Chargement initial synchronisé avec l'API puis rafraîchissement périodique.
    // oxlint-disable-next-line react/set-state-in-effect
    load();
    const timer = window.setInterval(() => {
      if (!document.hidden) load();
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
      requestIdRef.current += 1;
    };
  }, [load, intervalMs]);

  const refresh = useCallback(() => {
    setRefreshing(true);
    load({ manual: true });
  }, [load]);

  /**
   * Ouvre la modale de confirmation du retrait d'une présence.
   * @param {{ id: string|number, username: string }} presence
   */
  const requestRemove = useCallback((presence) => {
    setRemoveError(null);
    setFeedback(null);
    setRemoveTarget(presence);
  }, []);

  const cancelRemove = useCallback(() => {
    if (removing) return;
    setRemoveTarget(null);
    setRemoveError(null);
  }, [removing]);

  /**
   * Confirme le retrait de la présence sélectionnée.
   * La liste est mise à jour immédiatement ; les requêtes de liste en cours
   * sont invalidées pour ne pas réafficher la présence supprimée.
   */
  const confirmRemove = useCallback(async () => {
    if (!removeTarget || removing) return;
    const target = removeTarget;
    setRemoving(true);
    setRemoveError(null);

    try {
      await presenceService.remove(sessionId, target.id);
      requestIdRef.current += 1;
      setPresences((previous) =>
        previous.filter((item) => String(item.id) !== String(target.id))
      );
      setRemoveTarget(null);
      setFeedback({
        type: 'success',
        text: `Présence de « ${target.username} » retirée.`,
      });
    } catch (err) {
      setRemoveError(getApiErrorMessage(err, 'Erreur lors du retrait de la présence.'));
    } finally {
      setRemoving(false);
    }
  }, [removeTarget, removing, sessionId]);

  const dismissFeedback = useCallback(() => setFeedback(null), []);

  return {
    presences,
    loading,
    refreshing,
    error,
    lastUpdated,
    refresh,
    removeTarget,
    removing,
    removeError,
    feedback,
    requestRemove,
    cancelRemove,
    confirmRemove,
    dismissFeedback,
  };
};
