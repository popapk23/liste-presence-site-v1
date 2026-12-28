import { useCallback, useEffect, useRef, useState } from 'react';
import { sessionService } from '../../services/session.service';
import { presenceService } from '../../services/presence.service';
import { getApiErrorMessage } from '../../utils/apiError';
import { findConfirmation, isAlreadyConfirmedMessage, isSessionOpen } from '../../utils/presence';
import { formatTime } from '../../utils/date';

/**
 * Logique de la page « Présence » de l'élève.
 * - Charge la séance active et l'historique au montage (pour savoir si la
 *   présence est déjà confirmée, même après un rechargement de la page).
 * - Rafraîchit la séance active et l'historique toutes les 15 secondes
 *   (une confirmation faite dans un autre onglet est ainsi détectée).
 * - Confirme la présence et met à jour le statut sans rechargement.
 * @param {number} [pollIntervalMs=15000]
 */
export const useStudentPresence = (pollIntervalMs = 15000) => {
  const [activeSession, setActiveSession] = useState(null);
  const [history, setHistory] = useState([]);
  const [checking, setChecking] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [sessionError, setSessionError] = useState(null);
  const [historyError, setHistoryError] = useState(null);
  const [lastChecked, setLastChecked] = useState(null);
  const activeRequestRef = useRef(0);
  const historyRequestRef = useRef(0);

  const error = sessionError || historyError;

  /**
   * Interroge la séance active.
   * Un 404 signifie simplement qu'aucune séance n'est ouverte.
   */
  const loadActiveSession = useCallback(async () => {
    const requestId = ++activeRequestRef.current;
    try {
      const session = await sessionService.getActive();
      if (requestId === activeRequestRef.current) {
        setActiveSession(session || null);
        setSessionError(null);
        setLastChecked(new Date().toISOString());
      }
      return session;
    } catch (err) {
      if (requestId !== activeRequestRef.current) return null;
      if (err?.response?.status === 404) {
        setActiveSession(null);
        setSessionError(null);
      } else {
        setSessionError(
          getApiErrorMessage(err, 'Erreur lors de la recherche de la séance en cours.')
        );
      }
      setLastChecked(new Date().toISOString());
      return null;
    }
  }, []);

  /**
   * Recharge l'historique des présences de l'élève.
   * Les réponses obsolètes (antérieures à une confirmation optimiste) sont ignorées.
   * @param {{ silent?: boolean }} [options] - mode silencieux : ne remonte pas d'erreur.
   * @returns {Promise<boolean>} true si la resynchronisation a réussi.
   */
  const loadHistory = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++historyRequestRef.current;
    try {
      const refreshed = await presenceService.getMyHistory();
      if (requestId !== historyRequestRef.current) return true;
      setHistory(refreshed || []);
      setHistoryError(null);
      return true;
    } catch (err) {
      if (!silent && requestId === historyRequestRef.current) {
        setHistoryError(
          getApiErrorMessage(err, 'Erreur lors du chargement de votre statut de présence.')
        );
      }
      return false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      const [sessionResult, historyResult] = await Promise.allSettled([
        sessionService.getActive(),
        presenceService.getMyHistory(),
      ]);
      if (cancelled) return;

      if (sessionResult.status === 'fulfilled') {
        setActiveSession(sessionResult.value || null);
        setSessionError(null);
      } else if (sessionResult.reason?.response?.status === 404) {
        setActiveSession(null);
        setSessionError(null);
      } else {
        setSessionError(
          getApiErrorMessage(
            sessionResult.reason,
            'Erreur lors de la recherche de la séance en cours.'
          )
        );
      }

      if (historyResult.status === 'fulfilled') {
        setHistory(historyResult.value || []);
        setHistoryError(null);
      } else {
        setHistoryError(
          getApiErrorMessage(
            historyResult.reason,
            'Erreur lors du chargement de votre statut de présence.'
          )
        );
      }

      setLastChecked(new Date().toISOString());
      setChecking(false);
    };

    loadInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(async () => {
      if (document.hidden) return;
      const session = await loadActiveSession();
      // Si une séance est ouverte, l'historique est resynchronisé pour détecter
      // une confirmation faite dans un autre onglet ou rattraper un échec initial.
      if (isSessionOpen(session)) {
        await loadHistory();
      }
    }, pollIntervalMs);
    return () => window.clearInterval(timer);
  }, [loadActiveSession, loadHistory, pollIntervalMs]);

  /**
   * Confirme la présence pour la séance active.
   */
  const confirm = useCallback(async () => {
    if (!activeSession || confirming) return;
    setConfirming(true);
    setFeedback(null);

    try {
      const result = await presenceService.confirm();
      const confirmationTime = result?.presence?.confirmation_time || new Date().toISOString();

      // Mise à jour optimiste de l'historique local : l'élève voit immédiatement
      // le statut « Présence enregistrée ». On invalide les requêtes d'historique
      // en cours pour qu'elles ne puissent pas écraser cette mise à jour.
      historyRequestRef.current += 1;
      setHistory((previous) => [
        {
          id: activeSession.id,
          cours_name: activeSession.cours_name,
          date: activeSession.date,
          confirmation_time: confirmationTime,
        },
        ...previous.filter((item) => String(item.id) !== String(activeSession.id)),
      ]);
      setFeedback({
        type: 'success',
        text: `Votre présence a été confirmée à ${formatTime(confirmationTime)}.`,
      });

      // Resynchronisation silencieuse pour récupérer l'heure exacte du serveur.
      await loadHistory({ silent: true });
    } catch (err) {
      const message = getApiErrorMessage(err, 'Erreur lors de la confirmation de présence.');
      if (isAlreadyConfirmedMessage(message)) {
        // La présence existe déjà côté serveur : on resynchronise l'historique
        // pour récupérer l'heure réelle de confirmation, et on marque la séance
        // localement si l'historique ne la contient toujours pas.
        await loadHistory({ silent: true });
        setHistory((previous) =>
          previous.some((item) => String(item.id) === String(activeSession.id))
            ? previous
            : [
                {
                  id: activeSession.id,
                  cours_name: activeSession.cours_name,
                  date: activeSession.date,
                  confirmation_time: null,
                },
                ...previous,
              ]
        );
      }
      setFeedback({ type: 'error', text: message });
    } finally {
      setConfirming(false);
    }
  }, [activeSession, confirming, loadHistory]);

  const confirmedEntry = activeSession ? findConfirmation(history, activeSession.id) : null;

  return {
    activeSession,
    isOpen: isSessionOpen(activeSession),
    checking,
    confirming,
    confirmedEntry,
    isConfirmed: Boolean(confirmedEntry),
    feedback,
    error,
    lastChecked,
    confirm,
    refreshActiveSession: loadActiveSession,
  };
};
