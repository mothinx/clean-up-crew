---
paths:
  - "src/main.js"
  - "src/player.js"
  - "src/cleaning.js"
  - "src/collecting.js"
---

# Boucle de jeu

- `src/main.js` ne fait que créer le rendu, la ville et la liste `workSystems`, puis parcourt les systèmes du lieu où l’on est. Il ne contient aucune règle de jeu.
- Pour ajouter une fonctionnalité, écrire un fichier qui expose `reset()` et `update(dt, input)`, puis ajouter une ligne à `workSystems`. Au besoin : `animate(dt)`, `stop()`, `leave()` et `interact()`, décrits au-dessus de la liste. `enter(lieu)` donne le lieu où l'on arrive, voir [lieux.md](lieux.md).
- Un système qui fait un travail payé (nettoyer, ramasser…) suit [src/contracts/tasks/index.js](../../src/contracts/tasks/index.js).
- Le joueur ([src/player.js](../../src/player.js)) reste en premier : les autres visent depuis sa position.
