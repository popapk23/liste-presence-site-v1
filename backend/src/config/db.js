/**
 * Module de configuration de la base de données.
 * Ce fichier initialise la table users si elle n'existe pas.
 */
const Database = require('better-sqlite3');
const path = require('path');
require('dotenv').config();

// Chemin vers le fichier de base de données SQLite
const dbPath = process.env.DATABASE_PATH || path.resolve(__dirname, '../../database.sqlite');

// Initialisation de la connexion à la base de données
let db;
try {
    db = new Database(dbPath);
    console.log('Connecté à la base de données SQLite avec better-sqlite3.');

    // Création de la table users conformément au cahier des charges
    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT CHECK(role IN ('delegue', 'eleve')) NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
    console.log('Table users vérifiée/créée avec succès.');

    // Création de la table sessions conformément au cahier des charges
    db.exec(`
        CREATE TABLE IF NOT EXISTS sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date DATE NOT NULL,
            cours_name TEXT NOT NULL,
            is_active BOOLEAN NOT NULL DEFAULT 0,
            created_by INTEGER NOT NULL,
            FOREIGN KEY (created_by) REFERENCES users(id)
        )
    `);
    console.log('Table sessions vérifiée/créée avec succès.');

    // Création de la table presences conformément au cahier des charges
    db.exec(`
        CREATE TABLE IF NOT EXISTS presences (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            confirmation_time DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(session_id, user_id),
            FOREIGN KEY (session_id) REFERENCES sessions(id),
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `);
    console.log('Table presences vérifiée/créée avec succès.');
} catch (err) {
    console.error('Erreur lors de la connexion à SQLite:', err.message);
    process.exit(1);
}

// Exportation de la connexion pour utilisation dans les services
module.exports = db;
