# Skill : Build Environnement
Ceci est la procedure standard pour initialiser et optimiser l'environnement technique.

Etapes :
1. Configuration Workspace : Verifier ou creer le fichier pnpm-workspace.yaml a la racine avec les dossiers 'frontend' et 'backend'.
2. Nettoyage : Supprimer tous les dossiers node_modules et fichiers pnpm-lock.yaml dans /frontend et /backend pour eviter les doublons.
3. Installation Centralisee : Executer 'pnpm install' a la racine du projet.
4. Verification : Verifier que les dependances sont correctement installees et que le stockage est optimise via le store global pnpm.
5. Validation Lancement : Tester le demarrage rapide du backend et du frontend pour confirmer la stabilite.
