/**
 * Service de génération de rapports PDF.
 * Gère la création de documents PDF pour les listes de présences.
 */
const PDFDocument = require('pdfkit');
const presenceService = require('./presenceService');
const userService = require('./userService');
const db = require('../config/db');

/**
 * Formate une date/horodatage SQLite en format français lisible.
 * @param {string} value - ex: "2026-10-25T14:05:12.000Z" ou "2026-10-25 14:05:12" ou "2026-10-25"
 * @returns {string}
 */
const formatDateTime = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value || '—';
    const hasTime = value && !/^\d{4}-\d{2}-\d{2}$/.test(String(value).trim());
    return hasTime
        ? date.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
        : date.toLocaleDateString('fr-FR', { dateStyle: 'long' });
};

/**
 * Construit un filename sûr pour l'en-tête Content-Disposition :
 * - fallback ASCII (RFC 6266 : les headers doivent rester ASCII)
 * - + filename* UTF-8 encodé pour les noms avec accents
 * @param {Object} session
 * @returns {{ ascii: string, utf8: string }}
 */
const buildFilenames = (session) => {
    const base = `rapport_presence_${session.cours_name}_${session.date || ''}`;
    const stripped = base
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9-]+/g, '_')
        .replace(/_+/g, '_')
        .slice(0, 100);
    return {
        ascii: `${stripped || 'rapport_presence'}.pdf`,
        utf8: encodeURIComponent(`${base}.pdf`),
    };
};

/**
 * Génère un rapport PDF des présences pour une session donnée.
 * @param {number} sessionId - ID de la session.
 * @param {Function} res - Objet de réponse Express pour le streaming.
 * @returns {Promise<void>}
 */
const generatePresencePDF = async (sessionId, res) => {
    // 1. Récupération des données (avant tout header : permet une erreur 404 propre)
    const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId);
    if (!session) {
        throw new Error('Séance non trouvée.');
    }

    const presences = presenceService.getPresencesBySession(sessionId);
    const delegate = userService.getUserById(session.created_by);
    const filenames = buildFilenames(session);

    // 2. Création du document PDF
    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition',
        `attachment; filename="${filenames.ascii}"; filename*=UTF-8''${filenames.utf8}`);

    doc.pipe(res);

    // --- En-tête ---
    doc.font('Helvetica-Bold').fontSize(20).text('Rapport de Présences', { align: 'center' });
    doc.font('Helvetica').fontSize(10).fillColor('#6b7280')
        .text(`Généré le ${new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}`, {
            align: 'center',
        });
    doc.fillColor('#000000');
    doc.moveDown(2);

    // --- Bloc d'informations de la séance ---
    doc.font('Helvetica').fontSize(12);
    doc.text(`Cours : ${session.cours_name}`, { continued: false });
    doc.text(`Date : ${formatDateTime(session.date)}`);
    doc.text(`Délégué : ${delegate ? delegate.username : 'Inconnu'}`);
    doc.text(`Statut de la séance : ${session.is_active === 1 ? 'Ouverte' : 'Fermée'}`);
    doc.font('Helvetica-Bold').text(`Nombre de présents : ${presences.length}`);
    doc.moveDown(2);

    // --- Tableau des présences ---
    const tableTop = 200;
    const colIndex = 50;
    const colName = 85;
    const colTime = 400;

    // Bordure de fond d'en-tête du tableau
    doc.save();
    doc.rect(colIndex, tableTop - 6, 495, 24).fill('#eef2ff');
    doc.restore();

    doc.font('Helvetica-Bold').fontSize(12).fillColor('#111827');
    doc.text('#', colIndex, tableTop);
    doc.text("Nom de l'étudiant", colName, tableTop);
    doc.text('Heure de confirmation', colTime, tableTop);
    doc.fillColor('#000000');

    // Ligne de séparation sous l'en-tête
    doc.moveTo(colIndex, tableTop + 18).lineTo(colIndex + 495, tableTop + 18).strokeColor('#4338ca').stroke();
    doc.font('Helvetica').fontSize(12);

    // Données du tableau
    let currentY = tableTop + 32;
    const pageBottom = 750;

    presences.forEach((p, index) => {
        if (currentY > pageBottom) {
            doc.addPage();
            doc.font('Helvetica').fontSize(12);
            currentY = 50;
        }
        if (index % 2 === 1) {
            doc.save();
            doc.rect(colIndex, currentY - 4, 495, 20).fill('#fafafa');
            doc.restore();
            doc.font('Helvetica').fontSize(12);
        }
        doc.text(String(index + 1), colIndex, currentY);
        doc.text(p.username, colName, currentY);
        doc.text(formatDateTime(p.confirmation_time), colTime, currentY);
        currentY += 20;
    });

    if (presences.length === 0) {
        doc.fillColor('#6b7280').text("Aucun élève n'a confirmé sa présence.", colName, currentY);
        doc.fillColor('#000000');
    }

    // Ligne de séparation de fin + pied de page
    const footerY = Math.min(currentY + 40, pageBottom + 20);
    doc
        .moveTo(colIndex, footerY)
        .lineTo(colIndex + 495, footerY)
        .strokeColor('#9ca3af')
        .stroke();
    doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#6b7280')
        .text(
            `Séance #${session.id} — Liste de Présences`,
            colIndex,
            footerY + 6,
            { lineBreak: false }
        );

    doc.end();
};

module.exports = {
    generatePresencePDF
};
