const userService = require('../services/userService');
const { logAudit, logWarn, logError } = require('../utils/logger');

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
            logAudit('user_created', `Utilisateur créé : « ${user.username} »`, {
                actorId: req.user?.id ?? null,
                actorRole: req.user?.role ?? null,
                targetUserId: user.id,
                username: user.username,
                role: user.role,
                ip: req.ip,
            });
            res.status(201).json(user);
        } catch (error) {
            if (error.message.includes('UNIQUE constraint failed')) {
                logWarn('user_create_failed', 'Création d\'utilisateur refusée : nom déjà utilisé', {
                    actorId: req.user?.id ?? null,
                    username: req.body?.username || null,
                    ip: req.ip,
                });
                return res.status(400).json({ error: 'Le nom d\'utilisateur existe déjà.' });
            }
            logError('user_create_error', 'Erreur lors de la création de l\'utilisateur', {
                actorId: req.user?.id ?? null,
                username: req.body?.username || null,
                ip: req.ip,
                stack: error.stack,
            });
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
            logError('users_list_error', 'Erreur lors de la récupération des utilisateurs', {
                actorId: req.user?.id ?? null,
                ip: req.ip,
                stack: error.stack,
            });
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
            let failedCount = 0;
            for (const user of users) {
                try {
                    if (user.username && user.password && user.role) {
                        await userService.createUser({
                            username: user.username,
                            password: user.password,
                            role: user.role
                        });
                        importedCount++;
                    } else {
                        failedCount++;
                    }
                } catch (error) {
                    failedCount++;
                    logWarn('user_import_item_failed', `Échec de l'import de l'utilisateur « ${user.username || 'inconnu'} »`, {
                        actorId: req.user?.id ?? null,
                        username: user.username || null,
                        reason: error.message,
                    });
                    // On continue l'importation pour les autres utilisateurs
                }
            }

            logAudit('users_imported', `${importedCount} utilisateur(s) importé(s) sur ${users.length} demandé(s)`, {
                actorId: req.user?.id ?? null,
                actorRole: req.user?.role ?? null,
                totalRequested: users.length,
                importedCount,
                failedCount,
                ip: req.ip,
            });

            res.status(200).json({ message: `Importation terminée. ${importedCount} utilisateurs importés avec succès.` });
        } catch (error) {
            logError('users_import_error', 'Erreur lors de l\'importation des utilisateurs', {
                actorId: req.user?.id ?? null,
                ip: req.ip,
                stack: error.stack,
            });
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
                logWarn('user_update_forbidden', 'Tentative de modification d\'un compte tiers refusée', {
                    actorId: authUserId,
                    actorRole: authUserRole,
                    targetUserId: userId,
                    ip: req.ip,
                });
                return res.status(403).json({ error: 'Accès refusé : vous ne pouvez modifier que votre propre compte.' });
            }

            const updatedUser = await userService.updateUser(userId, { username, password });
            if (!updatedUser) {
                logWarn('user_update_not_found', 'Modification d\'un utilisateur introuvable', {
                    actorId: authUserId,
                    actorRole: authUserRole,
                    targetUserId: userId,
                    ip: req.ip,
                });
                return res.status(404).json({ error: 'Utilisateur non trouvé.' });
            }

            logAudit('user_updated', `Utilisateur modifié : « ${updatedUser.username} »`, {
                actorId: authUserId,
                actorRole: authUserRole,
                targetUserId: updatedUser.id,
                username: updatedUser.username,
                passwordChanged: Boolean(password),
                ip: req.ip,
            });

            res.status(200).json(updatedUser);
        } catch (error) {
            // Doublon d'identifiant (contrainte UNIQUE sur username)
            if (error.message && error.message.includes('UNIQUE constraint failed')) {
                logWarn('user_update_failed', 'Modification refusée : nom d\'utilisateur déjà utilisé', {
                    actorId: req.user?.id ?? null,
                    targetUserId: req.params.id,
                    ip: req.ip,
                });
                return res.status(400).json({ error: 'Le nom d\'utilisateur existe déjà.' });
            }
            logError('user_update_error', 'Erreur lors de la modification de l\'utilisateur', {
                actorId: req.user?.id ?? null,
                targetUserId: req.params.id,
                ip: req.ip,
                stack: error.stack,
            });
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
                logWarn('user_delete_not_found', 'Suppression d\'un utilisateur introuvable', {
                    actorId: req.user?.id ?? null,
                    actorRole: req.user?.role ?? null,
                    targetUserId: userId,
                    ip: req.ip,
                });
                return res.status(404).json({ error: 'Utilisateur non trouvé.' });
            }

            logAudit('user_deleted', `Utilisateur supprimé (ID ${userId})`, {
                actorId: req.user?.id ?? null,
                actorRole: req.user?.role ?? null,
                targetUserId: userId,
                ip: req.ip,
            });

            res.status(200).json({ message: 'Utilisateur supprimé avec succès.' });
        } catch (error) {
            // Un utilisateur qui a créé des séances ne peut pas être supprimé (contrainte FK)
            if (error.message && error.message.includes('FOREIGN KEY')) {
                logWarn('user_delete_failed', 'Suppression impossible : l\'utilisateur a créé des séances', {
                    actorId: req.user?.id ?? null,
                    targetUserId: req.params.id,
                    ip: req.ip,
                });
                return res.status(400).json({ error: 'Impossible de supprimer : cet utilisateur a créé des séances.' });
            }
            logError('user_delete_error', 'Erreur lors de la suppression de l\'utilisateur', {
                actorId: req.user?.id ?? null,
                targetUserId: req.params.id,
                ip: req.ip,
                stack: error.stack,
            });
            res.status(500).json({ error: 'Une erreur interne est survenue.' });
        }
    },
};

module.exports = userController;
