# Regles de Testing

## 1. Strategie de Test
- Cycle obligatoire : Tests Unitaires -> Tests E2E.
- Aucun code n'est valide sans le passage reussi de ces deux etapes.

## 2. Tests Unitaires
- Verification isolee de chaque fonction de logique metier (Services backend, Hooks frontend).
- Couverture prioritaire sur les fonctions critiques (hachage, validation de presence).

## 3. Tests de bout en bout (E2E)
- Verification des parcours utilisateurs complets (ex: Ouverture de session -> Confirmation presence -> Export PDF).
- Simulation d'un environnement local Wi-Fi.
