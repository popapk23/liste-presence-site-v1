/**
 * Contrôleur de gestion des séances.
 * Orchestre les requêtes HTTP et communique avec le service de session.
 */
const sessionService = require('../services/sessionService');

/**
 * Crée une nouvelle séance.
 */
const createSession = async (req, res) => {
    try {
        const { date, cours_name } = req.body;
        const userId = req.user.id; // L'ID vient du token JWT via authMiddleware

        if (!date || !cours_name) {
            return res.status(400).json({ error: 'Date et nom du cours sont requis.' });
        }
        const session = sessionService.createSession({ date, cours_name, created_by: userId });
        res.status(201).json(session);
    } catch (error) {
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
        res.json({ id: parseInt(id), is_active: newStatus });
    } catch (error) {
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
        console.error('Erreur lors de la récupération des séances:', error);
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
            return res.status(400).json({ error: 'ID de séance invalide.' });
        }
        const result = sessionService.deleteSession(id);
        res.status(200).json({ message: 'Séance supprimée avec succès.', ...result });
    } catch (error) {
        if (error.message === 'Séance non trouvée') {
            return res.status(404).json({ error: error.message });
        }
        console.error('Erreur lors de la suppression de la séance:', error);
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
