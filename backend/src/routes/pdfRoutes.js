const express = require('express');
const router = express.Router();
const pdfController = require('../controllers/pdfController');
const { authMiddleware, checkRole } = require('../middlewares/authMiddleware');

/**
 * Route pour exporter la liste des présences d'une session en PDF.
 * GET /api/sessions/:id/export
 */
router.get('/:id/export', authMiddleware, checkRole('delegue'), pdfController.exportSessionPDF);

module.exports = router;
