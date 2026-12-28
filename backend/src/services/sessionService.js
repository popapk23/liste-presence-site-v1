/**
 * Service de gestion des séances.
 * Contient la logique métier pour la création et la gestion de l'état des séances.
 */
const db = require('../config/db');

/**
 * Crée une nouvelle séance.
 * @param {Object} sessionData - Données de la séance { date, cours_name, created_by }
 * @returns {Object} La séance créée.
 */
const createSession = ({ date, cours_name, created_by }) => {
    const stmt = db.prepare(`
        INSERT INTO sessions (date, cours_name, is_active, created_by)
        VALUES (?, ?, 0, ?)
    `);
    const info = stmt.run(date, cours_name, created_by);
    return { id: info.lastInsertRowid, date, cours_name, is_active: 0, created_by };
};

/**
 * Bascule l'état actif/inactif d'une séance.
 * S'assure qu'une seule séance est active à la fois.
 * @param {number} id - ID de la séance.
 * @returns {boolean} Nouveau statut de la séance.
 */
const toggleSessionStatus = (id) => {
    const session = db.prepare('SELECT is_active FROM sessions WHERE id = ?').get(id);
    if (!session) throw new Error('Séance non trouvée');

    const newStatus = session.is_active === 1 ? 0 : 1;

    if (newStatus === 1) {
        // Désactiver toutes les autres séances pour garantir l'unicité de la séance active
        db.prepare('UPDATE sessions SET is_active = 0').run();
    }

    db.prepare('UPDATE sessions SET is_active = ? WHERE id = ?').run(newStatus, id);
    return !!newStatus;
};

/**
 * Récupère la séance actuellement active.
 * @returns {Object|null} La séance active ou null si aucune n'est active.
 */
const getActiveSession = () => {
    return db.prepare('SELECT * FROM sessions WHERE is_active = 1').get();
};

/**
 * Récupère toutes les séances (actives et fermées), des plus récentes aux plus anciennes.
 * @returns {Array} Liste des séances.
 */
const getAllSessions = () => {
    return db.prepare('SELECT * FROM sessions ORDER BY date DESC, id DESC').all();
};

/**
 * Supprime une séance et toutes les présences associées.
 * À utiliser après exportation du rapport PDF.
 * @param {number} id - ID de la séance.
 * @returns {Object} Informations sur la séance supprimée.
 */
const deleteSession = (id) => {
    const session = db.prepare('SELECT id, cours_name, date FROM sessions WHERE id = ?').get(id);
    if (!session) throw new Error('Séance non trouvée');

    const run = db.transaction((sessionId) => {
        const presences = db.prepare('DELETE FROM presences WHERE session_id = ?').run(sessionId);
        const result = db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
        return { deletedPresences: presences.changes };
    });

    const outcome = run(id);
    return { ...session, ...outcome };
};

module.exports = {
    createSession,
    toggleSessionStatus,
    getActiveSession,
    getAllSessions,
    deleteSession
};
