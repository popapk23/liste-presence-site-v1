/**
 * Contrôleur pour la gestion des présences.
 * Orchestre les requêtes HTTP et appelle le service de présence.
 */
const presenceService = require('../services/presenceService');
const { logAudit, logWarn, logError } = require('../utils/logger');

/**
 * Confirme la présence d'un élève.
 */
const confirmPresence = async (req, res) => {
    try {
        const userId = req.user.id; // L'ID vient du token JWT via authMiddleware

        // On récupère la session active via le service de session
        const sessionService = require('../services/sessionService');
        const session = sessionService.getActiveSession();

        if (!session) {
            logWarn('presence_confirm_failed', 'Confirmation de présence impossible : aucune séance active', {
                actorId: userId,
                actorRole: req.user?.role ?? null,
                ip: req.ip,
            });
            return res.status(400).json({ error: 'Aucune session active trouvée. Veuillez attendre que le délégué active la session.' });
        }

        const presence = presenceService.confirmPresence(session.id, userId);
        logAudit('presence_confirmed', `Présence confirmée par l'utilisateur #${userId} pour « ${session.cours_name} »`, {
            actorId: userId,
            actorRole: req.user?.role ?? null,
            sessionId: session.id,
            coursName: session.cours_name,
            presenceId: presence.id,
            ip: req.ip,
        });
        res.status(201).json({ message: 'Présence confirmée avec succès.', presence });
    } catch (error) {
        logWarn('presence_confirm_failed', 'Échec de la confirmation de présence', {
            actorId: req.user?.id ?? null,
            reason: error.message,
            ip: req.ip,
        });
        res.status(400).json({ error: error.message });
    }
};

/**
 * Retire la présence confirmée d'un utilisateur pour une session.
 * Réservé aux délégués (vérifié par le middleware checkRole sur la route).
 * Codes d'erreur : 400 identifiants invalides, 404 séance ou présence introuvable.
 */
const removePresence = async (req, res) => {
    try {
        const sessionId = Number(req.params.id);
        const userId = Number(req.params.userId);

        if (!Number.isInteger(sessionId) || sessionId <= 0 || !Number.isInteger(userId) || userId <= 0) {
            logWarn('presence_remove_failed', 'Retrait de présence refusé : identifiants invalides', {
                actorId: req.user?.id ?? null,
                sessionId: req.params.id,
                targetUserId: req.params.userId,
                ip: req.ip,
            });
            return res.status(400).json({ error: 'Identifiants de séance ou d\'utilisateur invalides.' });
        }

        const removed = presenceService.removePresence(sessionId, userId);
        if (!removed) {
            logWarn('presence_remove_not_found', 'Retrait de présence : aucune présence trouvée', {
                actorId: req.user?.id ?? null,
                sessionId,
                targetUserId: userId,
                ip: req.ip,
            });
            return res.status(404).json({ error: 'Aucune présence trouvée pour cet utilisateur dans cette séance.' });
        }

        logAudit('presence_removed', `Présence retirée : utilisateur #${userId}, séance #${sessionId}`, {
            actorId: req.user?.id ?? null,
            actorRole: req.user?.role ?? null,
            sessionId,
            targetUserId: userId,
            ip: req.ip,
        });

        res.status(200).json({ message: 'Présence retirée avec succès.' });
    } catch (error) {
        if (error.message === 'Séance non trouvée.') {
            logWarn('presence_remove_not_found', `Retrait de présence : séance #${req.params.id} introuvable`, {
                actorId: req.user?.id ?? null,
                sessionId: req.params.id,
                targetUserId: req.params.userId,
                ip: req.ip,
            });
            return res.status(404).json({ error: error.message });
        }
        logError('presence_remove_error', 'Erreur lors du retrait de la présence', {
            actorId: req.user?.id ?? null,
            sessionId: req.params.id,
            targetUserId: req.params.userId,
            ip: req.ip,
            stack: error.stack,
        });
        res.status(500).json({ error: 'Une erreur interne est survenue.' });
    }
};

/**
 * Récupère la liste des présents pour une session.
 */
const getPresencesBySession = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({ error: 'L\'ID de la session est requis.' });
        }

        const presences = presenceService.getPresencesBySession(id);
        res.status(200).json(presences);
    } catch (error) {
        logError('presences_list_error', 'Erreur lors de la récupération des présences', {
            sessionId: req.params.id,
            ip: req.ip,
            stack: error.stack,
        });
        res.status(500).json({ error: 'Une erreur interne est survenue.' });
    }
};

/**
 * Récupère l'historique des présences d'un élève.
 */
const getMyPresenceHistory = async (req, res) => {
    try {
        // On suppose que l'utilisateur est authentifié et son ID est dans req.user
        const userId = req.user ? req.user.id : parseInt(req.query.user_id);

        if (!userId) {
            return res.status(400).json({ error: 'L\'ID de l\'utilisateur est requis.' });
        }

        const history = presenceService.getPresenceHistoryByUser(userId);
        res.status(200).json(history);
    } catch (error) {
        logError('presence_history_error', 'Erreur lors de la récupération de l\'historique', {
            actorId: req.user?.id ?? null,
            ip: req.ip,
            stack: error.stack,
        });
        res.status(500).json({ error: 'Une erreur interne est survenue.' });
    }
};

module.exports = {
    confirmPresence,
    removePresence,
    getPresencesBySession,
    getMyPresenceHistory
};
