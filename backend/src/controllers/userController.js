const userService = require('../services/userService');

/**
 * Contrôleur pour la gestion des utilisateurs.
 */
const userController = {
    /**
     * Gère la création d'un utilisateur.
     * @param {Request} req - Requête Express.
     * @param {Response} res - Réponse Express.
     */
    async createUser(req, res) {
        try {
            const { username, password, role } = req.body;

            if (!username || !password || !role) {
                return res.status(400).json({ error: 'Username, password et role sont requis.' });
            }

            const user = await userService.createUser({ username, password, role });
            res.status(201).json(user);
        } catch (error) {
            if (error.message.includes('UNIQUE constraint failed')) {
                return res.status(400).json({ error: 'Le nom d\'utilisateur existe déjà.' });
            }
            console.error('Erreur lors de la création de l\'utilisateur:', error);
            res.status(500).json({ error: 'Une erreur interne est survenue.' });
        }
    },

    /**
     * Gère la récupération de la liste des utilisateurs.
     * @param {Request} req - Requête Express.
     * @param {Response} res - Réponse Express.
     */
    async getUsers(req, res) {
        try {
            const users = await userService.getAllUsers();
            res.status(200).json(users);
        } catch (error) {
            console.error('Erreur lors de la récupération des utilisateurs:', error);
            res.status(500).json({ error: 'Une erreur interne est survenue.' });
        }
    },

    /**
     * Gère l'importation d'utilisateurs depuis un fichier JSON.
     * @param {Request} req - Requête Express.
     * @param {Response} res - Réponse Express.
     */
    async importUsers(req, res) {
        try {
            const { users } = req.body;

            if (!users || !Array.isArray(users)) {
                return res.status(400).json({ error: 'Un tableau d\'utilisateurs est requis dans le corps de la requête.' });
            }

            let importedCount = 0;
            for (const user of users) {
                try {
                    if (user.username && user.password && user.role) {
                        await userService.createUser({
                            username: user.username,
                            password: user.password,
                            role: user.role
                        });
                        importedCount++;
                    }
                } catch (error) {
                    console.error(`Erreur lors de l'import de l'utilisateur ${user.username}:`, error);
                    // On continue l'importation pour les autres utilisateurs
                }
            }

            res.status(200).json({ message: `Importation terminée. ${importedCount} utilisateurs importés avec succès.` });
        } catch (error) {
            console.error('Erreur lors de l\'importation des utilisateurs:', error);
            res.status(500).json({ error: 'Une erreur interne est survenue.' });
        }
    },

    /**
     * Gère la modification d'un utilisateur.
     * @param {Request} req - Requête Express.
     * @param {Response} res - Réponse Express.
     */
    async updateUser(req, res) {
        try {
            const { id } = req.params;
            const userId = parseInt(id);
            const authUserId = req.user.id;
            const authUserRole = req.user.role;
            const { username, password } = req.body;

            // Validation des droits d'accès :
            // 1. Le délégué peut modifier tout le monde.
            // 2. L'élève peut modifier uniquement son propre compte.
            if (authUserRole !== 'delegue' && authUserId !== userId) {
                return res.status(403).json({ error: 'Accès refusé : vous ne pouvez modifier que votre propre compte.' });
            }

            const updatedUser = await userService.updateUser(userId, { username, password });
            if (!updatedUser) {
                return res.status(404).json({ error: 'Utilisateur non trouvé.' });
            }

            res.status(200).json(updatedUser);
        } catch (error) {
            // Doublon d'identifiant (contrainte UNIQUE sur username)
            if (error.message && error.message.includes('UNIQUE constraint failed')) {
                return res.status(400).json({ error: 'Le nom d\'utilisateur existe déjà.' });
            }
            console.error('Erreur lors de la modification de l\'utilisateur:', error);
            res.status(500).json({ error: 'Une erreur interne est survenue.' });
        }
    },

    /**
     * Gère la suppression d'un utilisateur.
     * @param {Request} req - Requête Express.
     * @param {Response} res - Réponse Express.
     */
    async deleteUser(req, res) {
        try {
            const { id } = req.params;
            const userId = parseInt(id);

            // La suppression est strictement réservée au rôle 'delegue'.
            // Le middleware checkRole('delegue') gère déjà cette vérification au niveau de la route.

            const deleted = await userService.deleteUser(userId);
            if (!deleted) {
                return res.status(404).json({ error: 'Utilisateur non trouvé.' });
            }

            res.status(200).json({ message: 'Utilisateur supprimé avec succès.' });
        } catch (error) {
            // Un utilisateur qui a créé des séances ne peut pas être supprimé (contrainte FK)
            if (error.message && error.message.includes('FOREIGN KEY')) {
                return res.status(400).json({ error: 'Impossible de supprimer : cet utilisateur a créé des séances.' });
            }
            console.error('Erreur lors de la suppression de l\'utilisateur:', error);
            res.status(500).json({ error: 'Une erreur interne est survenue.' });
        }
    },
};

module.exports = userController;
