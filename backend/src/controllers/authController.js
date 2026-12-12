const userService = require('../services/userService');
const authService = require('../services/authService');
const bcrypt = require('bcryptjs');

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
                return res.status(400).json({ error: 'Nom d\'utilisateur et mot de passe sont requis.' });
            }

            // Récupération de l'utilisateur
            const user = await userService.getUserByUsername(username);
            if (!user) {
                return res.status(401).json({ error: 'Identifiants invalides.' });
            }

            // Vérification du mot de passe
            const isMatch = await bcrypt.compare(password, user.password_hash);
            if (!isMatch) {
                return res.status(401).json({ error: 'Identifiants invalides.' });
            }

            // Génération du jeton
            const token = authService.generateToken(user);

            res.status(200).json({
                token,
                user: {
                    id: user.id,
                    username: user.username,
                    role: user.role
                }
            });
        } catch (error) {
            console.error('Erreur lors de la connexion:', error);
            res.status(500).json({ error: 'Une erreur interne est survenue.' });
        }
    }
};

module.exports = authController;
