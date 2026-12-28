/**
 * Utilitaires partagés pour l'état des séances et des présences.
 */

/**
 * Indique si une séance est ouverte aux confirmations.
 * Le backend renvoie is_active sous forme de 0/1 (SQLite) ou de booléen.
 * @param {Object|null|undefined} session
 * @returns {boolean}
 */
export const isSessionOpen = (session) => session?.is_active === 1 || session?.is_active === true;

/**
 * Retrouve la confirmation de présence de l'utilisateur pour une séance donnée.
 * L'historique renvoyé par /presences/my-history utilise l'identifiant de la séance.
 * @param {Array} history - Historique des présences.
 * @param {string|number|null|undefined} sessionId - Identifiant de la séance.
 * @returns {Object|null}
 */
export const findConfirmation = (history, sessionId) => {
  if (!Array.isArray(history) || sessionId === null || sessionId === undefined) return null;
  return history.find((item) => String(item.id) === String(sessionId)) || null;
};

/**
 * Détecte le message backend signifiant qu'une présence a déjà été confirmée.
 * @param {string} message
 * @returns {boolean}
 */
export const isAlreadyConfirmedMessage = (message) =>
  typeof message === 'string' && /déjà été confirmée/i.test(message);
