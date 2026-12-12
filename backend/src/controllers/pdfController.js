/**
 * Contrôleur pour la génération de rapports PDF.
 */
const pdfService = require('../services/pdfService');

/**
 * Gère la demande d'exportation PDF d'une séance.
 * Codes d'erreur alignés avec docs/backend_api.md §4 :
 *  - 400 : ID invalide
 *  - 404 : séance inexistante
 *  - 500 : erreur interne
 * @param {Object} req - Requête Express.
 * @param {Object} res - Réponse Express.
 */
const exportSessionPDF = async (req, res) => {
    try {
        const sessionId = parseInt(req.params.id);
        if (isNaN(sessionId)) {
            return res.status(400).json({ error: 'ID de session invalide.' });
        }
        await pdfService.generatePresencePDF(sessionId, res);
    } catch (error) {
        console.error('Erreur contrôleur PDF:', error);
        if (!res.headersSent) {
            if (error.message && error.message.includes('non trouvée')) {
                return res.status(404).json({ error: error.message });
            }
            return res.status(500).json({ error: 'Une erreur interne est survenue.' });
        }
        // Sécurité : si le flux a déjà démarré, on ne peut plus renvoyer du JSON
        res.end();
    }
};

module.exports = {
    exportSessionPDF
};
