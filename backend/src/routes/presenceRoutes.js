/**
 * Routes pour la gestion des présences.
 */
const express = require('express');
const router = express.Router();
const presenceController = require('../controllers/presenceController');
const { authMiddleware } = require('../middlewares/authMiddleware');

/**
 * Route pour confirmer la présence d'un élève.
 * POST /api/presences/confirm
 */
router.post('/confirm', authMiddleware, presenceController.confirmPresence);

/**
 * Récupère l'historique des présences de l'utilisateur connecté.
 * GET /api/presences/my-history
 */
router.get('/my-history', authMiddleware, presenceController.getMyPresenceHistory);

module.exports = router;
