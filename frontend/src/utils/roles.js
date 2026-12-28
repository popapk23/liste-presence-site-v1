/**
 * Utilitaires liés aux rôles et à leurs espaces de navigation.
 */

/**
 * Retourne la page d'accueil d'un rôle.
 * @param {string|null|undefined} role - 'delegue' ou 'eleve'.
 * @returns {string}
 */
export const getHomePath = (role) => {
  if (role === 'delegue') return '/delegue/seances';
  if (role === 'eleve') return '/eleve/presence';
  return '/login';
};

/**
 * Retourne le libellé français d'un rôle.
 * @param {string|null|undefined} role
 * @returns {string}
 */
export const getRoleLabel = (role) => {
  if (role === 'delegue') return 'Délégué';
  if (role === 'eleve') return 'Élève';
  return 'Utilisateur';
};
