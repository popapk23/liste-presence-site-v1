/**
 * Environnement isolé pour les tests Jest.
 * Doit être chargé avant tout require de src/config/db.js afin que les tests
 * utilisent une base SQLite temporaire dédiée et jamais backend/database.sqlite.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { randomBytes } = require('crypto');

const testDbDir = path.join(os.tmpdir(), 'presence-tests');
fs.mkdirSync(testDbDir, { recursive: true });

const testDbFile = path.join(
    testDbDir,
    `jest-${process.pid}-${randomBytes(4).toString('hex')}.sqlite`
);
process.env.DATABASE_PATH = testDbFile;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'secret_de_test';
// Port aléatoire pour éviter tout conflit avec un backend déjà lancé en local.
process.env.PORT = '0';
