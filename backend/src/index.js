require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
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

// Lancement du serveur
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Serveur démarré sur le port ${PORT}`);
});

module.exports = app; // Exporté pour les tests éventuels
