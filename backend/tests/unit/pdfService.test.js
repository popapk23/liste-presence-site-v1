const pdfService = require('../../src/services/pdfService');
const db = require('../../src/config/db');
const presenceService = require('../../src/services/presenceService');

describe('PdfService', () => {
    let sessionId;

    beforeAll(() => {
        db.prepare('DELETE FROM presences').run();
        db.prepare('DELETE FROM sessions').run();
        db.prepare('DELETE FROM users').run();

        const delegate = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run('delegate1', 'hash', 'delegue');
        const delegateId = delegate.lastInsertRowid;

        const session = db.prepare('INSERT INTO sessions (cours_name, date, created_by, is_active) VALUES (?, ?, ?, ?)').run('PDF Course', '2023-10-22', delegateId, 1);
        sessionId = session.lastInsertRowid;

        const student = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run('student1', 'hash', 'eleve');
        const studentId = student.lastInsertRowid;

        db.prepare('INSERT INTO presences (session_id, user_id, confirmation_time) VALUES (?, ?, CURRENT_TIMESTAMP)').run(sessionId, studentId);
    });

    test('doit lever une erreur si la session pour le PDF n\'existe pas', async () => {
        const mockRes = {
            setHeader: jest.fn(),
            pipe: jest.fn()
        };

        await expect(pdfService.generatePresencePDF(9999, mockRes)).rejects.toThrow('Séance non trouvée.');
    });

    test('doit configurer les headers de réponse pour le PDF', async () => {
        const mockRes = {
            setHeader: jest.fn(),
            pipe: jest.fn()
        };

        // On ne teste pas le flux PDFKit complet ici car c'est complexe à mocker,
        // mais on vérifie que le service commence le processus correctement.

        // On utilise un try-catch car pdfkit.end() pourrait être appelé asynchronement
        try {
            await pdfService.generatePresencePDF(sessionId, mockRes);
        } catch (e) {
            // On ignore les erreurs de flux après le test des headers
        }

        expect(mockRes.setHeader).toHaveBeenCalledWith('Content-Type', 'application/pdf');
        expect(mockRes.setHeader).toHaveBeenCalledWith('Content-Disposition', expect.stringContaining('attachment; filename=rapport_presence_'));
    });
});
