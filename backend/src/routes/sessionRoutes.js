const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/sessionController');
const presenceController = require('../controllers/presenceController');
const { authMiddleware, checkRole } = require('../middlewares/authMiddleware');

/**
 * Routes pour la gestion des séances
 */

// Liste des séances (ouvertes et fermées) - Réservé aux délégués
router.get('/', authMiddleware, checkRole('delegue'), sessionController.getAllSessions);

// Création d'une séance - Réservé aux délégués
router.post('/', authMiddleware, checkRole('delegue'), sessionController.createSession);

// Basculer l'état actif/inactif d'une séance - Réservé aux délégués
router.put('/:id/toggle', authMiddleware, checkRole('delegue'), sessionController.toggleSessionStatus);

// Supprimer une séance et ses présences (après exportation) - Réservé aux délégués
router.delete('/:id', authMiddleware, checkRole('delegue'), sessionController.deleteSession);

// Récupérer la séance en cours
router.get('/active', sessionController.getActiveSession);

// Liste des présences pour une séance donnée
router.get('/:id/presences', presenceController.getPresencesBySession);

// Retirer la présence confirmée d'un utilisateur pour une séance - Réservé aux délégués
router.delete('/:id/presences/:userId', authMiddleware, checkRole('delegue'), presenceController.removePresence);

module.exports = router;
