/**
 * Analyse le contenu d'un fichier d'import d'utilisateurs (JSON ou CSV).
 * Format JSON accepté : tableau direct ou objet { users: [...] }.
 * Format CSV accepté : entêtes username,password,role (insensibles à la casse).
 */

/**
 * @param {string} fileName - Nom du fichier (utilisé pour détecter le JSON).
 * @param {string} text - Contenu texte du fichier.
 * @returns {Array<{username: string, password: string, role: string}>}
 */
export const parseImportContent = (fileName, text) => {
  const content = typeof text === 'string' ? text : '';
  const lowerName = String(fileName || '').toLowerCase();

  if (lowerName.endsWith('.json')) {
    const data = JSON.parse(content);
    const users = Array.isArray(data) ? data : data?.users;
    if (!Array.isArray(users)) {
      throw new Error('Le JSON doit être un tableau d\'utilisateurs ou contenir une clé "users".');
    }
    return users;
  }

  const lines = content.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('Le fichier CSV est vide ou ne contient pas de données.');
  }

  const headers = lines[0].split(',').map((header) => header.trim().toLowerCase());
  const indices = {
    username: headers.indexOf('username'),
    password: headers.indexOf('password'),
    role: headers.indexOf('role'),
  };

  if (indices.username === -1 || indices.password === -1 || indices.role === -1) {
    throw new Error('Le CSV doit contenir les colonnes "username", "password" et "role".');
  }

  return lines.slice(1).map((line) => {
    const cells = line.split(',').map((cell) => cell.trim());
    return {
      username: cells[indices.username],
      password: cells[indices.password],
      role: cells[indices.role],
    };
  });
};

/**
 * Lit un fichier navigateur puis analyse son contenu.
 * @param {File} file
 * @returns {Promise<Array<{username: string, password: string, role: string}>>}
 */
export const parseUserImportFile = async (file) => {
  const text = await file.text();
  return parseImportContent(file.name, text);
};
