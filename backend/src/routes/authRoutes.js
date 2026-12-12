const express = require('express');
const authController = require('../controllers/authController');

const router = express.Router();

/**
 * Route de connexion.
 * POST /api/auth/login
 */
router.post('/login', authController.login);

module.exports = router;
