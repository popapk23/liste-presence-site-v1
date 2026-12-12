# Skill : Tests et Deploiement
Ceci est la procedure standard pour la validation finale et le déploiement.

Etapes :
1. Tests Unitaires : Executer tous les tests de logique isolée.
2. Tests E2E : Simuler le parcours utilisateur complet (Front -> Back -> DB).
3. Correction : Si un test échoue, renvoyer le code au développement.
4. Docker Build : Construire l'image Docker.
5. Docker Compose : Lancer l'infrastructure et vérifier la santé du système.
