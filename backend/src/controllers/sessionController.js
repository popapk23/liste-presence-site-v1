/**
 * Contrôleur de gestion des séances.
 * Orchestre les requêtes HTTP et communique avec le service de session.
 */
const sessionService = require('../services/sessionService');
const { logAudit, logWarn, logError } = require('../utils/logger');

/**
 * Crée une nouvelle séance.
 */
const createSession = async (req, res) => {
    try {
        const { date, cours_name } = req.body;
        const userId = req.user.id; // L'ID vient du token JWT via authMiddleware

        if (!date || !cours_name) {
            logWarn('session_create_failed', 'Création de séance refusée : champs manquants', {
                actorId: userId,
                ip: req.ip,
            });
            return res.status(400).json({ error: 'Date et nom du cours sont requis.' });
        }
        const session = sessionService.createSession({ date, cours_name, created_by: userId });
        logAudit('session_created', `Séance créée : « ${session.cours_name} »`, {
            actorId: userId,
            actorRole: req.user?.role ?? null,
            sessionId: session.id,
            coursName: session.cours_name,
            date: session.date,
            ip: req.ip,
        });
        res.status(201).json(session);
    } catch (error) {
        logError('session_create_error', 'Erreur lors de la création de la séance', {
            actorId: req.user?.id ?? null,
            ip: req.ip,
            stack: error.stack,
        });
        res.status(500).json({ error: 'Une erreur interne est survenue.' });
    }
};

/**
 * Bascule l'état actif/inactif d'une séance.
 */
const toggleSessionStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const newStatus = sessionService.toggleSessionStatus(id);
        logAudit('session_toggled', `Séance #${id} ${newStatus ? 'ouverte' : 'fermée'}`, {
            actorId: req.user?.id ?? null,
            actorRole: req.user?.role ?? null,
            sessionId: Number(id),
            isActive: Boolean(newStatus),
            ip: req.ip,
        });
        res.json({ id: parseInt(id), is_active: newStatus });
    } catch (error) {
        logWarn('session_toggle_failed', `Basculement impossible pour la séance #${req.params.id}`, {
            actorId: req.user?.id ?? null,
            sessionId: req.params.id,
            reason: error.message,
            ip: req.ip,
        });
        res.status(404).json({ error: error.message });
    }
};

/**
 * Récupère la séance active.
 */
const getActiveSession = async (req, res) => {
    try {
        const session = sessionService.getActiveSession();
        if (!session) {
            return res.status(404).json({ error: 'Aucune séance active trouvée.' });
        }
        res.json(session);
    } catch (error) {
        logError('active_session_error', 'Erreur lors de la récupération de la séance active', {
            ip: req.ip,
            stack: error.stack,
        });
        res.status(500).json({ error: 'Une erreur interne est survenue.' });
    }
};

/**
 * Récupère toutes les séances (ouvertes et fermées).
 */
const getAllSessions = async (req, res) => {
    try {
        const sessions = sessionService.getAllSessions();
        res.status(200).json(sessions);
    } catch (error) {
        logError('sessions_list_error', 'Erreur lors de la récupération des séances', {
            actorId: req.user?.id ?? null,
            ip: req.ip,
            stack: error.stack,
        });
        res.status(500).json({ error: 'Une erreur interne est survenue.' });
    }
};

/**
 * Supprime une séance et les présences associées.
 */
const deleteSession = async (req, res) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (Number.isNaN(id)) {
            logWarn('session_delete_failed', 'Suppression de séance refusée : ID invalide', {
                actorId: req.user?.id ?? null,
                sessionId: req.params.id,
                ip: req.ip,
            });
            return res.status(400).json({ error: 'ID de séance invalide.' });
        }
        const result = sessionService.deleteSession(id);
        logAudit('session_deleted', `Séance supprimée : « ${result.cours_name} » (ID ${id})`, {
            actorId: req.user?.id ?? null,
            actorRole: req.user?.role ?? null,
            sessionId: id,
            coursName: result.cours_name,
            date: result.date,
            deletedPresences: result.deletedPresences,
            ip: req.ip,
        });
        res.status(200).json({ message: 'Séance supprimée avec succès.', ...result });
    } catch (error) {
        if (error.message === 'Séance non trouvée') {
            logWarn('session_delete_not_found', `Suppression d'une séance introuvable (#${req.params.id})`, {
                actorId: req.user?.id ?? null,
                sessionId: req.params.id,
                ip: req.ip,
            });
            return res.status(404).json({ error: error.message });
        }
        logError('session_delete_error', 'Erreur lors de la suppression de la séance', {
            actorId: req.user?.id ?? null,
            sessionId: req.params.id,
            ip: req.ip,
            stack: error.stack,
        });
        res.status(500).json({ error: 'Une erreur interne est survenue.' });
    }
};

module.exports = {
    createSession,
    toggleSessionStatus,
    getActiveSession,
    getAllSessions,
    deleteSession
};
