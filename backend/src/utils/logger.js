/**
 * Module de journalisation centralisé.
 * Écrit les événements au format JSON Lines dans le dossier `logs/` :
 *  - logs/app-YYYY-MM-DD.log   : tous les événements (requêtes, actions, erreurs) ;
 *  - logs/audit-YYYY-MM-DD.log : événements de sécurité et d'audit ;
 *  - logs/error-YYYY-MM-DD.log : erreurs uniquement.
 * Affiche également les logs dans le terminal (sauf en environnement de test).
 */
const fs = require('fs');
const path = require('path');

const DEFAULT_LOG_DIR = path.resolve(__dirname, '../../../logs');
const LOG_DIR = process.env.LOG_DIR
    ? path.resolve(process.env.LOG_DIR)
    : DEFAULT_LOG_DIR;
const LOG_TO_CONSOLE = process.env.LOG_CONSOLE !== 'false' && process.env.NODE_ENV !== 'test';

const SENSITIVE_KEY_PATTERN = /password|passwd|token|secret|authorization|password_hash|cookie/i;

/**
 * Masque récursivement les champs sensibles avant écriture dans les logs.
 * @param {*} value
 * @param {number} depth
 * @returns {*}
 */
const sanitize = (value, depth = 0) => {
    if (value === null || value === undefined) return value;
    if (depth > 5) return '[Tronqué]';
    if (Array.isArray(value)) return value.map((item) => sanitize(item, depth + 1));
    if (typeof value === 'object') {
        if (value instanceof Error) {
            return { name: value.name, message: value.message, stack: value.stack };
        }
        const result = {};
        for (const [key, item] of Object.entries(value)) {
            result[key] = SENSITIVE_KEY_PATTERN.test(key) ? '[Masqué]' : sanitize(item, depth + 1);
        }
        return result;
    }
    return value;
};

/**
 * Retourne la date du jour au format YYYY-MM-DD pour nommer les fichiers.
 * @returns {string}
 */
const getDateStamp = () => new Date().toISOString().slice(0, 10);

/**
 * Ajoute une ligne dans un fichier de log sans faire planter l'application.
 * @param {string} fileName
 * @param {string} line
 */
const appendToFile = (fileName, line) => {
    try {
        fs.mkdirSync(LOG_DIR, { recursive: true });
        fs.appendFileSync(path.join(LOG_DIR, fileName), `${line}\n`, 'utf8');
    } catch (error) {
        console.error('[LOGS] Impossible d\'écrire dans le fichier de log :', error.message);
    }
};

/**
 * Écrit un événement journalisé.
 * @param {'INFO'|'WARN'|'ERROR'|'AUDIT'} level
 * @param {string} event - Identifiant technique de l'événement (ex: auth_login_success).
 * @param {string} message - Description lisible en français.
 * @param {Object} [meta] - Métadonnées complémentaires (masquées si sensibles).
 */
const writeLog = (level, event, message, meta = {}) => {
    const timestamp = new Date().toISOString();
    const safeMeta = sanitize(meta || {});
    const entry = {
        timestamp,
        level,
        event,
        message,
        ...(safeMeta && typeof safeMeta === 'object' ? safeMeta : { meta: safeMeta }),
    };

    let line;
    try {
        line = JSON.stringify(entry);
    } catch (error) {
        line = JSON.stringify({
            timestamp,
            level,
            event,
            message,
            serializationError: error.message,
        });
    }

    const dateStamp = getDateStamp();
    appendToFile(`app-${dateStamp}.log`, line);

    if (level === 'AUDIT' || level === 'WARN') {
        // Les avertissements de sécurité sont aussi conservés dans le journal d'audit.
        appendToFile(`audit-${dateStamp}.log`, line);
    }
    if (level === 'ERROR') {
        appendToFile(`error-${dateStamp}.log`, line);
    }

    if (LOG_TO_CONSOLE) {
        const metaText = Object.keys(safeMeta || {}).length > 0 ? ` ${JSON.stringify(safeMeta)}` : '';
        const consoleLine = `[${timestamp}] [${level}] ${event} - ${message}${metaText}`;
        if (level === 'ERROR') {
            console.error(consoleLine);
        } else if (level === 'WARN') {
            console.warn(consoleLine);
        } else {
            console.log(consoleLine);
        }
    }
};

const logInfo = (event, message, meta) => writeLog('INFO', event, message, meta);
const logWarn = (event, message, meta) => writeLog('WARN', event, message, meta);
const logError = (event, message, meta) => writeLog('ERROR', event, message, meta);
const logAudit = (event, message, meta) => writeLog('AUDIT', event, message, meta);

module.exports = {
    LOG_DIR,
    sanitize,
    logInfo,
    logWarn,
    logError,
    logAudit,
};
