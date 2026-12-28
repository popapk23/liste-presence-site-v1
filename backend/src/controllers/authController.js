const userService = require('../services/userService');
const authService = require('../services/authService');
const bcrypt = require('bcryptjs');
const { logAudit, logWarn, logError } = require('../utils/logger');

/**
 * Contrôleur pour l'authentification.
 */
const authController = {
    /**
     * Gère la connexion de l'utilisateur.
     * @param {Request} req - Requête Express.
     * @param {Response} res - Réponse Express.
     */
    async login(req, res) {
        try {
            const { username, password } = req.body;

            if (!username || !password) {
                logWarn('auth_login_failed', 'Tentative de connexion avec des identifiants incomplets', {
                    username: username || null,
                    ip: req.ip,
                    reason: 'missing_credentials',
                });
                return res.status(400).json({ error: 'Nom d\'utilisateur et mot de passe sont requis.' });
            }

            // Récupération de l'utilisateur
            const user = await userService.getUserByUsername(username);
            if (!user) {
                logAudit('auth_login_failed', `Échec de connexion pour « ${username} »`, {
                    username,
                    ip: req.ip,
                    reason: 'utilisateur_inconnu',
                });
                return res.status(401).json({ error: 'Identifiants invalides.' });
            }

            // Vérification du mot de passe
            const isMatch = await bcrypt.compare(password, user.password_hash);
            if (!isMatch) {
                logAudit('auth_login_failed', `Échec de connexion pour « ${username} »`, {
                    userId: user.id,
                    username: user.username,
                    ip: req.ip,
                    reason: 'mot_de_passe_incorrect',
                });
                return res.status(401).json({ error: 'Identifiants invalides.' });
            }

            // Génération du jeton
            const token = authService.generateToken(user);

            logAudit('auth_login_success', `Connexion réussie pour « ${user.username} »`, {
                userId: user.id,
                username: user.username,
                role: user.role,
                ip: req.ip,
            });

            res.status(200).json({
                token,
                user: {
                    id: user.id,
                    username: user.username,
                    role: user.role
                }
            });
        } catch (error) {
            logError('auth_login_error', 'Erreur lors de la connexion', {
                username: req.body?.username || null,
                ip: req.ip,
                stack: error.stack,
            });
            res.status(500).json({ error: 'Une erreur interne est survenue.' });
        }
    }
};

module.exports = authController;
