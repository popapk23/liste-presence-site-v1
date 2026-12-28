/**
 * Service de gestion des présences.
 * Contient la logique métier pour la confirmation et la récupération des présences.
 */
const db = require('../config/db');

/**
 * Confirme la présence d'un utilisateur pour une session donnée.
 * @param {number} sessionId - ID de la session.
 * @param {number} userId - ID de l'utilisateur.
 * @returns {object} L'enregistrement de la présence créée.
 * @throws {Error} Si la session n'est pas active ou si la présence existe déjà.
 */
const confirmPresence = (sessionId, userId) => {
    // 1. Vérifier que la session existe et est active
    const session = db.prepare('SELECT is_active FROM sessions WHERE id = ?').get(sessionId);

    if (!session) {
        throw new Error('Session non trouvée.');
    }

    if (session.is_active !== 1) {
        throw new Error('La session n\'est pas active. Vous ne pouvez pas confirmer votre présence.');
    }

    // 2. Vérifier si l'utilisateur a déjà confirmé sa présence
    const existingPresence = db.prepare('SELECT id FROM presences WHERE session_id = ? AND user_id = ?').get(sessionId, userId);

    if (existingPresence) {
        throw new Error('Votre présence a déjà été confirmée pour cette session.');
    }

    // 3. Enregistrer la présence
    const stmt = db.prepare('INSERT INTO presences (session_id, user_id, confirmation_time) VALUES (?, ?, CURRENT_TIMESTAMP)');
    const result = stmt.run(sessionId, userId);

    return {
        id: result.lastInsertRowid,
        session_id: sessionId,
        user_id: userId
    };
};

/**
 * Retire la présence confirmée d'un utilisateur pour une session donnée.
 * Permet au délégué d'annuler une confirmation frauduleuse.
 * L'élève pourra de nouveau confirmer tant que la session est active.
 * @param {number} sessionId - ID de la session.
 * @param {number} userId - ID de l'utilisateur dont la présence est retirée.
 * @returns {boolean} True si une présence a été supprimée, false sinon.
 * @throws {Error} Si la session n'existe pas.
 */
const removePresence = (sessionId, userId) => {
    const session = db.prepare('SELECT id FROM sessions WHERE id = ?').get(sessionId);
    if (!session) {
        throw new Error('Séance non trouvée.');
    }

    const result = db
        .prepare('DELETE FROM presences WHERE session_id = ? AND user_id = ?')
        .run(sessionId, userId);
    return result.changes > 0;
};

/**
 * Récupère la liste des utilisateurs présents pour une session donnée.
 * @param {number} sessionId - ID de la session.
 * @returns {Array} Liste des utilisateurs présents.
 */
const getPresencesBySession = (sessionId) => {
    const query = `
        SELECT u.id, u.username, p.confirmation_time
        FROM presences p
        JOIN users u ON p.user_id = u.id
        WHERE p.session_id = ?
        ORDER BY p.confirmation_time DESC
    `;
    return db.prepare(query).all(sessionId);
};

/**
 * Récupère l'historique des présences pour un élève spécifique.
 * @param {number} userId - ID de l'élève.
 * @returns {Array} Liste des séances où l'élève était présent.
 */
const getPresenceHistoryByUser = (userId) => {
    const query = `
        SELECT s.id, s.date, s.cours_name, p.confirmation_time
        FROM presences p
        JOIN sessions s ON p.session_id = s.id
        WHERE p.user_id = ?
        ORDER BY s.date DESC
    `;
    return db.prepare(query).all(userId);
};

module.exports = {
    confirmPresence,
    removePresence,
    getPresencesBySession,
    getPresenceHistoryByUser
};
