FROM node:20-alpine

# Installation de pnpm
RUN npm install -g pnpm

WORKDIR /app

# Copie des fichiers de dépendances
COPY package.json pnpm-lock.yaml* ./

# Installation des dépendances
RUN pnpm install --frozen-lockfile

# Copie du reste du code source
COPY . .

# Création du dossier pour la base de données et attribution des droits
RUN mkdir -p /app/data

# Exposition du port 3000
EXPOSE 3000

# Lancement du serveur
CMD ["node", "src/index.js"]
