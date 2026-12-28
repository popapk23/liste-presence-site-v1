import { useCallback, useEffect, useState } from 'react';
import { presenceService } from '../../services/presence.service';
import { getApiErrorMessage } from '../../utils/apiError';

/**
 * Charge l'historique de présence de l'élève connecté et permet de le rafraîchir.
 */
export const useStudentHistory = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async ({ manual = false } = {}) => {
    try {
      const data = await presenceService.getMyHistory();
      setHistory(data || []);
      setError(null);
      return data;
    } catch (err) {
      const message = getApiErrorMessage(err, 'Erreur lors du chargement de l\'historique.');
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
      if (manual) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // Chargement initial synchronisé avec l'API : les états sont mis à jour après la requête.
    // oxlint-disable-next-line react/set-state-in-effect
    load().catch(() => {});
  }, [load]);

  const refresh = useCallback(() => {
    setRefreshing(true);
    load({ manual: true }).catch(() => {});
  }, [load]);

  return { history, loading, refreshing, error, refresh };
};
