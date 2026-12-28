/**
 * Utilitaires de formatage des dates en français.
 * Toutes les fonctions acceptent une date ISO, une date SQLite ou un objet Date.
 */

/**
 * Convertit une valeur en Date valide.
 * Les dates seules au format YYYY-MM-DD sont interprétées en heure locale
 * pour éviter un décalage de jour lors de l'affichage.
 * @param {string|Date|null|undefined} value
 * @returns {Date|null}
 */
export const toDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

  if (typeof value === 'string') {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (dateOnly) {
      const date = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
      return Number.isNaN(date.getTime()) ? null : date;
    }
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * Formate une date en date longue : « lundi 28 décembre 2026 ».
 * @param {string|Date|null|undefined} value
 * @param {string} fallback
 * @returns {string}
 */
export const formatLongDate = (value, fallback = '—') => {
  const date = toDate(value);
  if (!date) return fallback;
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
};

/**
 * Formate une date sans le jour de la semaine : « 28 décembre 2026 ».
 * @param {string|Date|null|undefined} value
 * @param {string} fallback
 * @returns {string}
 */
export const formatTableDate = (value, fallback = '—') => {
  const date = toDate(value);
  if (!date) return fallback;
  return new Intl.DateTimeFormat('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
};

/**
 * Formate une date et une heure : « 28/12/2026 14:05 ».
 * @param {string|Date|null|undefined} value
 * @param {string} fallback
 * @returns {string}
 */
export const formatDateTime = (value, fallback = '—') => {
  const date = toDate(value);
  if (!date) return fallback;
  return new Intl.DateTimeFormat('fr-FR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

/**
 * Formate uniquement l'heure : « 14:05 ».
 * @param {string|Date|null|undefined} value
 * @param {string} fallback
 * @returns {string}
 */
export const formatTime = (value, fallback = '—') => {
  const date = toDate(value);
  if (!date) return fallback;
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

/**
 * Formate uniquement l'heure avec les secondes : « 14:05:32 ».
 * @param {string|Date|null|undefined} value
 * @param {string} fallback
 * @returns {string}
 */
export const formatTimeWithSeconds = (value, fallback = '—') => {
  const date = toDate(value);
  if (!date) return fallback;
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
};
