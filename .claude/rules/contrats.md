---
paths:
  - "src/contracts/**"
  - "src/progress.js"
  - "src/money.*"
---

# Contrats et argent

- Un fichier par contrat dans `src/contracts/`. Pour en ajouter un, créer son fichier et ajouter une ligne à `CONTRACTS` dans [src/contracts/index.js](../../src/contracts/index.js), qui décrit ses champs. `npm test` vérifie que ses taches et ses détritus sont bien placés, sauf la place des portes et des fenêtres : regarder chaque tache posée sur une maison.
- `index.js`, `pay.js` et `job.js` ne touchent pas à la page. L'écran de paie est à part (`summary.js`) ; le tableau qui propose les contrats est dans la base (`src/base/contractDoor.js`).
- Une tache tenace s'écrit `tough(niveau, tache)`. Le tableau annonce tout seul l'upgrade qu'elle demande.
- L'argent et tout ce qui est gagné passent par [src/progress.js](../../src/progress.js), seul à lire et écrire la sauvegarde. Elle contient les identifiants des contrats et des améliorations : ne jamais les renommer.
- La mesure `?perf` joue le contrat `moyen` : la garder stable pour comparer les versions.
