# Regles Backend

## 1. Structure Modulaire
- Separation des responsabilites en trois couches :
  - Routes : Definition des points d'entree API.
  - Controllers : Gestion des requetes et reponses.
  - Services : Logique metier pure et acces aux donnees.
- Interdiction de mettre la logique metier directement dans les routes.

## 2. API et Communication
- Format d'echange : JSON.
- Gestion d'erreurs standardisee avec codes HTTP appropries.
- Modularisation des middlewares (auth, validation, logs).

## 3. Persistance
- Utilisation de SQLite via un module de gestion de base de donnees isole pour faciliter la maintenance.
