/**
 * Middleware de journalisation des requêtes HTTP.
 * Enregistre chaque requête à la fin de la réponse avec son statut,
 * sa durée, l'adresse IP et l'utilisateur authentifié éventuel.
 */
const { logInfo, logWarn, logError } = require('../utils/logger');

const requestLogger = (req, res, next) => {
    const startedAt = process.hrtime.bigint();

    res.on('finish', () => {
        const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
        const roundedDuration = Math.round(durationMs * 100) / 100;
        const meta = {
            ip: req.ip || req.socket?.remoteAddress || null,
            method: req.method,
            path: req.originalUrl,
            status: res.statusCode,
            durationMs: roundedDuration,
            userId: req.user?.id ?? null,
            role: req.user?.role ?? null,
            userAgent: req.get('user-agent') || null,
        };

        const message = `${req.method} ${req.originalUrl} -> ${res.statusCode} (${roundedDuration} ms)`;

        if (res.statusCode >= 500) {
            logError('http_request', message, meta);
        } else if (res.statusCode >= 400) {
            logWarn('http_request', message, meta);
        } else {
            logInfo('http_request', message, meta);
        }
    });

    next();
};

module.exports = requestLogger;
