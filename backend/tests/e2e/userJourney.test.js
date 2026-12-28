const request = require('supertest');
const app = require('../../src/index');
const db = require('../../src/config/db');
const bcrypt = require('bcryptjs');

describe('E2E User Journey', () => {
    let delegateToken;
    let studentToken;
    let sessionId;
    let studentId;

    beforeAll(async () => {
        // Nettoyage complet
        db.prepare('DELETE FROM presences').run();
        db.prepare('DELETE FROM sessions').run();
        db.prepare('DELETE FROM users').run();

        // Création manuelle du délégué
        const salt = await bcrypt.genSalt(10);
        const delegateHash = await bcrypt.hash('delegatePass', salt);
        const delegate = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run('delegue_test', delegateHash, 'delegue');

        // Création manuelle de l'élève
        const studentHash = await bcrypt.hash('studentPass', salt);
        const student = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run('eleve_test', studentHash, 'eleve');
        studentId = student.lastInsertRowid;
    });

    test('Parcours complet : Login Délégué -> Session -> Login Élève -> Présence', async () => {
        // 1. Login Délégué
        const loginDelegateRes = await request(app)
            .post('/api/auth/login')
            .send({ username: 'delegue_test', password: 'delegatePass' });

        expect(loginDelegateRes.status).toBe(200);
        delegateToken = loginDelegateRes.body.token;

        // 2. Création de session
        const createSessionRes = await request(app)
            .post('/api/sessions')
            .set('Authorization', `Bearer ${delegateToken}`)
            .send({ cours_name: 'Cours de Test E2E', date: '2023-10-22' });

        expect(createSessionRes.status).toBe(201);
        sessionId = createSessionRes.body.id;

        // 3. Activation de session
        const activateSessionRes = await request(app)
            .put(`/api/sessions/${sessionId}/toggle`)
            .set('Authorization', `Bearer ${delegateToken}`)
            .send({});

        expect(activateSessionRes.status).toBe(200);

        // 4. Login Élève
        const loginStudentRes = await request(app)
            .post('/api/auth/login')
            .send({ username: 'eleve_test', password: 'studentPass' });

        expect(loginStudentRes.status).toBe(200);
        studentToken = loginStudentRes.body.token;

        // 5. Confirmation présence
        const confirmRes = await request(app)
            .post('/api/presences/confirm')
            .set('Authorization', `Bearer ${studentToken}`)
            .send({});

        expect(confirmRes.status).toBe(201);

        // 6. Vérification de la liste des présents
        const listRes = await request(app)
            .get(`/api/sessions/${sessionId}/presences`)
            .set('Authorization', `Bearer ${delegateToken}`)
            .send({});

        expect(listRes.status).toBe(200);
        expect(listRes.body).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ username: 'eleve_test' })
            ])
        );
    });

    test('Retrait d\'une présence frauduleuse par le délégué', async () => {
        // 7. Un élève ne peut pas retirer une présence (route réservée au délégué)
        const forbiddenRes = await request(app)
            .delete(`/api/sessions/${sessionId}/presences/${studentId}`)
            .set('Authorization', `Bearer ${studentToken}`);

        expect(forbiddenRes.status).toBe(403);

        // Sans jeton, la route est également refusée
        const unauthorizedRes = await request(app)
            .delete(`/api/sessions/${sessionId}/presences/${studentId}`);

        expect(unauthorizedRes.status).toBe(401);

        // 8. Le délégué retire la présence confirmée
        const removeRes = await request(app)
            .delete(`/api/sessions/${sessionId}/presences/${studentId}`)
            .set('Authorization', `Bearer ${delegateToken}`);

        expect(removeRes.status).toBe(200);
        expect(removeRes.body).toEqual({ message: 'Présence retirée avec succès.' });

        // 9. La liste des présents et l'historique de l'élève sont mis à jour
        const listAfterRemoveRes = await request(app)
            .get(`/api/sessions/${sessionId}/presences`)
            .set('Authorization', `Bearer ${delegateToken}`);

        expect(listAfterRemoveRes.status).toBe(200);
        expect(listAfterRemoveRes.body).toEqual([]);

        const historyRes = await request(app)
            .get('/api/presences/my-history')
            .set('Authorization', `Bearer ${studentToken}`);

        expect(historyRes.status).toBe(200);
        expect(historyRes.body).toEqual([]);

        // 10. Retirer une présence inexistante renvoie 404
        const missingRes = await request(app)
            .delete(`/api/sessions/${sessionId}/presences/${studentId}`)
            .set('Authorization', `Bearer ${delegateToken}`);

        expect(missingRes.status).toBe(404);
    });
});
