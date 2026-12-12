const authService = require('../services/authService');

/**
 * Middleware pour vérifier l'authentification JWT.
 */
const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Accès non autorisé. Jeton manquant.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = authService.verifyToken(token);

    if (!decoded) {
        return res.status(401).json({ error: 'Accès non autorisé. Jeton invalide ou expiré.' });
    }

    // Ajout des informations de l'utilisateur à la requête
    req.user = decoded;
    next();
};

/**
 * Middleware pour vérifier le rôle de l'utilisateur.
 * @param {string} role - Le rôle requis.
 */
const checkRole = (role) => {
    return (req, res, next) => {
        if (!req.user || req.user.role !== role) {
            return res.status(403).json({ error: `Accès refusé. Le rôle ${role} est requis.` });
        }
        next();
    };
};

module.exports = {
    authMiddleware,
    checkRole,
};
