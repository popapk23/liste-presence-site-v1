require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const { logInfo, logWarn, logError } = require('./utils/logger');
const requestLogger = require('./middlewares/requestLogger');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(requestLogger);
app.use(cors());
app.use(express.json());

// Routes
const userRoutes = require('./routes/userRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const presenceRoutes = require('./routes/presenceRoutes');
const pdfRoutes = require('./routes/pdfRoutes');
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/presences', presenceRoutes);
app.use('/api/sessions', pdfRoutes);

// Endpoint de test pour vérifier la santé du serveur
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

// Route inconnue : journalisée puis réponse JSON homogène
app.use((req, res) => {
    logWarn('route_not_found', `Route introuvable : ${req.method} ${req.originalUrl}`, {
        ip: req.ip,
        method: req.method,
        path: req.originalUrl,
    });
    res.status(404).json({ error: 'Route introuvable.' });
});

// Gestionnaire d'erreurs global : journalise toute erreur non gérée
app.use((err, req, res, next) => {
    logError('unhandled_error', err.message || 'Erreur interne non gérée', {
        ip: req.ip,
        method: req.method,
        path: req.originalUrl,
        userId: req.user?.id ?? null,
        role: req.user?.role ?? null,
        stack: err.stack,
    });
    if (res.headersSent) return next(err);
    res.status(500).json({ error: 'Une erreur interne est survenue.' });
});

// Lancement du serveur
app.listen(PORT, '0.0.0.0', () => {
    logInfo('server_started', `Serveur démarré sur le port ${PORT}`, {
        port: PORT,
        nodeEnv: process.env.NODE_ENV || 'development',
    });
});

module.exports = app; // Exporté pour les tests éventuels
