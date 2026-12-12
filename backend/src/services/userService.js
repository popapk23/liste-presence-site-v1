const db = require('../config/db');
const bcrypt = require('bcryptjs');

/**
 * Service de gestion des utilisateurs.
 */
const userService = {
    /**
     * Crée un nouvel utilisateur dans la base de données.
     * @param {Object} userData - Données de l'utilisateur (username, password, role).
     * @returns {Object} L'utilisateur créé sans le mot de passe.
     */
    async createUser({ username, password, role }) {
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const stmt = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)');
        const info = stmt.run(username, passwordHash, role);

        return {
            id: info.lastInsertRowid,
            username,
            role
        };
    },

    /**
     * Récupère la liste de tous les utilisateurs.
     * @returns {Array} Liste des utilisateurs.
     */
    async getAllUsers() {
        const stmt = db.prepare('SELECT id, username, role, created_at FROM users');
        return stmt.all();
    },

    /**
     * Récupère un utilisateur par son nom d'utilisateur.
     * @param {string} username - Nom d'utilisateur.
     * @returns {Object|null} L'utilisateur ou null.
     */
    getUserByUsername(username) {
        return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    },

    /**
     * Récupère un utilisateur par son ID.
     * @param {number} id - ID de l'utilisateur.
     * @returns {Object|null} L'utilisateur ou null.
     */
    getUserById(id) {
        return db.prepare('SELECT id, username, role FROM users WHERE id = ?').get(id);
    },

    /**
     * Met à jour les informations d'un utilisateur.
     * @param {number} id - ID de l'utilisateur à modifier.
     * @param {Object} updateData - Données à mettre à jour (username, password).
     * @returns {Object|null} L'utilisateur mis à jour ou null.
     */
    async updateUser(id, { username, password }) {
        const user = this.getUserById(id);
        if (!user) return null;

        let updateFields = [];
        let params = [];

        if (username) {
            updateFields.push('username = ?');
            params.push(username);
        }

        if (password) {
            const salt = await bcrypt.genSalt(10);
            const passwordHash = await bcrypt.hash(password, salt);
            updateFields.push('password_hash = ?');
            params.push(passwordHash);
        }

        if (updateFields.length === 0) return user;

        params.push(id);
        const query = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
        db.prepare(query).run(...params);

        return this.getUserById(id);
    },

    /**
     * Supprime un utilisateur de la base de données.
     * Les présences liées sont supprimées d'abord (FK sans CASCADE).
     * Note : si l'utilisateur a créé des séances, la FK (created_by)
     * bloque la suppression → message clair côté contrôleur.
     * @param {number} id - ID de l'utilisateur à supprimer.
     * @returns {boolean} True si l'utilisateur a été supprimé, false sinon.
     */
    deleteUser(id) {
        db.prepare('DELETE FROM presences WHERE user_id = ?').run(id);
        const info = db.prepare('DELETE FROM users WHERE id = ?').run(id);
        return info.changes > 0;
    },
};

module.exports = userService;
