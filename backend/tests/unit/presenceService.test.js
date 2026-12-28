const presenceService = require('../../src/services/presenceService');
const db = require('../../src/config/db');

describe('PresenceService', () => {
    let sessionId;
    let userId;

    beforeAll(() => {
        // Nettoyage des tables
        db.prepare('DELETE FROM presences').run();
        db.prepare('DELETE FROM sessions').run();
        db.prepare('DELETE FROM users').run();

        // Création d'un utilisateur
        const user = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run('student1', 'hash', 'eleve');
        userId = user.lastInsertRowid;

        // Création d'un délégué pour la session (contrainte FOREIGN KEY)
        const delegate = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run('delegate1', 'hash', 'delegue');
        const delegateId = delegate.lastInsertRowid;

        // Création d'une session active
        const session = db.prepare('INSERT INTO sessions (cours_name, date, created_by, is_active) VALUES (?, ?, ?, ?)').run('Test Course', '2023-10-22', delegateId, 1);
        sessionId = session.lastInsertRowid;
    });

    test('doit confirmer la présence si la session est active', () => {
        const result = presenceService.confirmPresence(sessionId, userId);
        expect(result).toHaveProperty('id');
        expect(result.user_id).toBe(userId);
    });

    test('doit bloquer les doublons de présence', () => {
        // La première confirmation a déjà été faite dans le test précédent
        expect(() => {
            presenceService.confirmPresence(sessionId, userId);
        }).toThrow('Votre présence a déjà été confirmée pour cette session.');
    });

    test('doit bloquer la confirmation si la session est inactive', () => {
        // Désactiver la session
        db.prepare('UPDATE sessions SET is_active = 0 WHERE id = ?').run(sessionId);

        expect(() => {
            presenceService.confirmPresence(sessionId, userId);
        }).toThrow('La session n\'est pas active. Vous ne pouvez pas confirmer votre présence.');
    });

    test('doit lever une erreur si la session n\'existe pas', () => {
        expect(() => {
            presenceService.confirmPresence(9999, userId);
        }).toThrow('Session non trouvée.');
    });

    test('doit retirer la présence confirmée d\'un élève', () => {
        const removed = presenceService.removePresence(sessionId, userId);

        expect(removed).toBe(true);
        expect(presenceService.getPresencesBySession(sessionId)).toHaveLength(0);
        expect(presenceService.getPresenceHistoryByUser(userId)).toHaveLength(0);
    });

    test('doit signaler l\'absence de présence à retirer', () => {
        expect(presenceService.removePresence(sessionId, userId)).toBe(false);
    });

    test('doit refuser le retrait si la session n\'existe pas', () => {
        expect(() => {
            presenceService.removePresence(9999, userId);
        }).toThrow('Séance non trouvée.');
    });
});
