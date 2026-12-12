# Skill : Verification du Code (Audit)
Ceci est la procedure standard pour l'audit de qualité et sécurité.

Etapes :
1. Analyse du Diff : Comparer le nouveau code avec la version précédente.
2. Verfication Rules : Passer le code au crible de toutes les regles dans .claude/rules/.
3. Check Modularité : Verifier l'absence de fichiers monolithes et la séparation UI/Logique.
4. Check Sécurité : Rechercher des secrets en dur ou des failles d'injection.
5. Rapport : Lister précisément les corrections obligatoires avant validation.
