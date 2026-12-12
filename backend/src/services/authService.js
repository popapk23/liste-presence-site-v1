const jwt = require('jsonwebtoken');

// Clé secrète pour la signature des jetons (devrait être dans .env)
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-12345';

/**
 * Génère un jeton JWT pour un utilisateur
 * @param {Object} user - L'objet utilisateur
 * @returns {string} Le jeton JWT généré
 */
const generateToken = (user) => {
    return jwt.sign(
        { id: user.id, role: user.role },
        JWT_SECRET,
        { expiresIn: '24h' }
    );
};

/**
 * Vérifie la validité d'un jeton JWT
 * @param {string} token - Le jeton à vérifier
 * @returns {Object|null} Le contenu décodé du jeton ou null si invalide
 */
const verifyToken = (token) => {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (error) {
        return null;
    }
};

module.exports = {
    generateToken,
    verifyToken,
};
