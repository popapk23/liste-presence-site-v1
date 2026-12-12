import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Domaines locaux servis par le DNS du projet (dossier `dns/`).
 *
 * Vite refuse par défaut les requêtes dont l'en-tête Host n'est ni `localhost`
 * ni une adresse IP : sans cette liste, `http://presence.lan:5173` renverrait
 * « Blocked request. This host is not allowed. ».
 * Un préfixe par point autorise le domaine et ses sous-domaines.
 */
const LOCAL_ALLOWED_HOSTS = ['.lan', '.local']

// Possibilité d'ajouter d'autres noms sans modifier ce fichier :
//   VITE_ALLOWED_HOSTS="mon-domaine.test,autre.lan" pnpm dev
const extraAllowedHosts = (process.env.VITE_ALLOWED_HOSTS || '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean)

const allowedHosts = [...LOCAL_ALLOWED_HOSTS, ...extraAllowedHosts]

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts,
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts,
  },
})
