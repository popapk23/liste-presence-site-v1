/**
 * Extrait un message d'erreur lisible depuis une erreur Axios ou une erreur standard.
 * Le backend renvoie toujours ses erreurs sous la forme { error: "..." }.
 * @param {unknown} error - Erreur interceptée (Axios, Error ou valeur quelconque).
 * @param {string} fallback - Message affiché si aucun message exploitable n'est trouvé.
 * @returns {string}
 */
export const getApiErrorMessage = (error, fallback = 'Une erreur est survenue.') => {
  const data = error?.response?.data;
  if (data && typeof data === 'object') {
    if (data.error) return data.error;
    if (data.message) return data.message;
  }

  if (typeof error?.message === 'string' && error.message.trim()) {
    return error.message;
  }

  return fallback;
};
