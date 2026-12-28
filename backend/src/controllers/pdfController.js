/**
 * Contrôleur pour la génération de rapports PDF.
 */
const pdfService = require('../services/pdfService');
const { logAudit, logWarn, logError } = require('../utils/logger');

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
            logWarn('pdf_export_failed', 'Export PDF refusé : ID de séance invalide', {
                actorId: req.user?.id ?? null,
                sessionId: req.params.id,
                ip: req.ip,
            });
            return res.status(400).json({ error: 'ID de session invalide.' });
        }
        await pdfService.generatePresencePDF(sessionId, res);
        logAudit('pdf_exported', `Export PDF de la séance #${sessionId}`, {
            actorId: req.user?.id ?? null,
            actorRole: req.user?.role ?? null,
            sessionId,
            ip: req.ip,
        });
    } catch (error) {
        if (!res.headersSent) {
            if (error.message && error.message.includes('non trouvée')) {
                logWarn('pdf_export_failed', `Export PDF : séance #${req.params.id} introuvable`, {
                    actorId: req.user?.id ?? null,
                    sessionId: req.params.id,
                    ip: req.ip,
                });
                return res.status(404).json({ error: error.message });
            }
            logError('pdf_export_error', 'Erreur lors de l\'export PDF', {
                actorId: req.user?.id ?? null,
                sessionId: req.params.id,
                ip: req.ip,
                stack: error.stack,
            });
            return res.status(500).json({ error: 'Une erreur interne est survenue.' });
        }
        logError('pdf_export_stream_error', 'Erreur pendant le flux PDF', {
            actorId: req.user?.id ?? null,
            sessionId: req.params.id,
            ip: req.ip,
            stack: error.stack,
        });
        // Sécurité : si le flux a déjà démarré, on ne peut plus renvoyer du JSON
        res.end();
    }
};

module.exports = {
    exportSessionPDF
};
