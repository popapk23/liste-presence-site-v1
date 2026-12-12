# Skill : Developpement Fonctionnalite Backend
Ceci est la procedure standard pour implementer une fonctionnalité serveur.

Etapes :
1. Definition de la Route : Ajouter le point d'entree dans le dossier routes.
2. Implementation du Controller : Gérer la reception de la requête et la réponse HTTP.
3. Logique Metier (Service) : Implementer la logique pure dans un Service isole.
4. Accès Donnees : Ecrire la requête SQLite via le module de persistance.
5. Tests Unitaires : Verifier la logique du service de manière isolée.
