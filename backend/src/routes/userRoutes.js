const express = require('express');
const userController = require('../controllers/userController');
const { authMiddleware, checkRole } = require('../middlewares/authMiddleware');

const router = express.Router();

/**
 * Routes pour la gestion des utilisateurs.
 */

// Création d'un utilisateur - Réservé aux délégués
router.post('/', authMiddleware, checkRole('delegue'), userController.createUser);

// Liste des utilisateurs - Réservé aux délégués
router.get('/', authMiddleware, checkRole('delegue'), userController.getUsers);

// Importation d'utilisateurs - Réservé aux délégués
router.post('/import', authMiddleware, checkRole('delegue'), userController.importUsers);

// Modification d'un utilisateur - Autorisé pour délégué ou propriétaire (élève)
router.put('/:id', authMiddleware, userController.updateUser);

// Suppression d'un utilisateur - Réservé aux délégués
router.delete('/:id', authMiddleware, checkRole('delegue'), userController.deleteUser);

module.exports = router;
