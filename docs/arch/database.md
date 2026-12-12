# Architecture Base de Donnees - SQLite (better-sqlite3)

## 1. Technologie
- Moteur : SQLite
- Librairie : `better-sqlite3` (choisie pour sa stabilite sur Windows et ses performances synchrones).

## 2. Schema des Tables

### Table `users`
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `username`: TEXT UNIQUE NOT NULL
- `password_hash`: TEXT NOT NULL
- `role`: TEXT NOT NULL (Valeurs: 'delegue', 'eleve')
- `created_at`: DATETIME DEFAULT CURRENT_TIMESTAMP

### Table `sessions`
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `date`: DATE NOT NULL
- `cours_name`: TEXT NOT NULL
- `is_active`: BOOLEAN DEFAULT 0 (1 = ouverte pour confirmation, 0 = fermee)
- `created_by`: INTEGER FOREIGN KEY REFERENCES users(id)

### Table `presences`
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `session_id`: INTEGER FOREIGN KEY REFERENCES sessions(id)
- `user_id`: INTEGER FOREIGN KEY REFERENCES users(id)
- `confirmation_time`: DATETIME DEFAULT CURRENT_TIMESTAMP
- UNIQUE(session_id, user_id) -- Prevention des doublons de presence

## 2. Relations
- Un `user` (delegue) peut creer plusieurs `sessions`.
- Une `session` peut contenir plusieurs `presences`.
- Un `user` (eleve) peut avoir plusieurs `presences` (une par session).

## 3. Strategie de Sauvegarde
- Sauvegarde automatique du fichier `.sqlite` a chaque fermeture de session.
- Exportation periodique des rapports PDF pour archivage externe.
