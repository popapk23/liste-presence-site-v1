const userService = require('../../src/services/userService');
const bcrypt = require('bcryptjs');
const db = require('../../src/config/db');

describe('UserService', () => {
    let testUser;

    beforeAll(() => {
        // Nettoyage des tables liées pour éviter les erreurs de contrainte FOREIGN KEY
        db.prepare('DELETE FROM presences').run();
        db.prepare('DELETE FROM sessions').run();
        db.prepare('DELETE FROM users').run();
    });

    test('doit hacher le mot de passe lors de la création d\'un utilisateur', async () => {
        const userData = {
            username: 'testuser',
            password: 'password123',
            role: 'eleve'
        };

        const user = await userService.createUser(userData);

        // Vérification que le mot de passe n'est pas stocké en clair
        const userInDb = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
        expect(userInDb.password_hash).not.toBe(userData.password);

        // Vérification du hachage via bcrypt
        const isMatch = await bcrypt.compare(userData.password, userInDb.password_hash);
        expect(isMatch).toBe(true);
    });

    test('doit créer un utilisateur avec les bonnes informations', async () => {
        const userData = {
            username: 'info_user',
            password: 'password456',
            role: 'delegue'
        };

        const user = await userService.createUser(userData);

        expect(user.username).toBe(userData.username);
        expect(user.role).toBe(userData.role);
        expect(user.id).toBeDefined();
    });
});
