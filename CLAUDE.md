# Guide Operationnel - Claude Code

## Guide de Lancement (Quick Start)
- Backend : cd backend && npm install && npm start
- Frontend : cd frontend && npm install && npm run dev
- Infrastructure : docker-compose up -d

## Systeme d'Agents
Le systeme est orchestre par le Coordinateur (Claude Code principal), qui delegue aux experts suivants :
- Frontend : Expert UI/UX React/Tailwind (.claude/agents/frontend.md).
- Backend : Expert API Node/Express (.claude/agents/backend.md).
- Donnees : Expert SQLite et PDF (.claude/agents/donnees.md).
- Tests et Ops : Garant Qualite et Docker (.claude/agents/tests_ops.md).
- Auditeur : Critique Independant et Securite (.claude/agents/auditeur.md).

## Workflow de Developpement
Toute nouvelle fonctionnalite doit suivre strictement ce cycle :
1. Analyse : Etude du besoin via DOCS.md et /docs/arch/.
2. Planification : Creation d'un plan d'execution detaille.
3. Developpement : Implementation par les agents specialises.
4. Audit : Revue de code par l'Auditeur puis corrections.
5. Validation : Passage des Tests Unitaires puis Tests E2E.
6. Livraison : Synthese finale et rapport de validation.

## Normes de Production
- Langue : Francais obligatoire (code, commentaires, docs).
- Commits : Format conventionnel (feat:, fix:, docs:, refactor:).
- Qualite : Aucune fonctionnalite n'est consideree comme terminee sans le feu vert de l'Auditeur et le succes des tests E2E.

## Cartographie du Projet
- DOCS.md : Cahier des charges (Le besoin).
- /docs/arch/ : Architecture technique (Le plan).
- .claude/ : Intelligence du systeme (Agents, Rules, Skills).
- /frontend : Code source Frontend.
- /backend : Code source Backend.
