---
paths:
  - "src/main.js"
  - "src/player.js"
  - "src/cleaning.js"
  - "src/collecting.js"
---

# Boucle de jeu

- `src/main.js` ne fait que créer le rendu, la ville et la liste `systems`, puis parcourt cette liste. Il ne contient aucune règle de jeu.
- Pour ajouter une fonctionnalité, écrire un fichier qui expose `reset()` et `update(dt, input)`, puis ajouter une ligne à `systems`. Au besoin : `load(contract)`, `animate(dt)`, `stop()` et `done`, décrits au-dessus de la liste. `enter(lieu)` donne le lieu où l'on arrive, voir [lieux.md](lieux.md).
- Le joueur ([src/player.js](../../src/player.js)) reste en premier : les autres visent depuis sa position.
