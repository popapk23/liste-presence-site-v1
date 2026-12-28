/**
 * Découpe une liste en pages et borne la page demandée.
 * @param {Array} items - Liste complète à paginer.
 * @param {number} requestedPage - Page souhaitée (commence à 1).
 * @param {number} perPage - Nombre d'éléments par page.
 * @returns {{items: Array, page: number, totalPages: number, totalItems: number, hasPrevious: boolean, hasNext: boolean}}
 */
export const paginate = (items = [], requestedPage = 1, perPage = 20) => {
  const safeItems = Array.isArray(items) ? items : [];
  const safePerPage = Math.max(1, Number(perPage) || 20);
  const totalItems = safeItems.length;
  const computedPages = Math.max(1, Math.ceil(totalItems / safePerPage));
  const numericPage = Math.max(1, Number(requestedPage) || 1);
  const page = Math.min(numericPage, computedPages);
  const startIndex = (page - 1) * safePerPage;

  return {
    items: safeItems.slice(startIndex, startIndex + safePerPage),
    page,
    totalPages: totalItems === 0 ? 0 : computedPages,
    totalItems,
    hasPrevious: page > 1,
    hasNext: page < computedPages,
  };
};
