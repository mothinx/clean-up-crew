---
paths:
  - "src/revival/**"
  - "src/places/**"
---

# Le lieu qui revit

Plus un lieu est propre, plus il a de couleurs, de lumière et d'habitants. Tout est dans `src/revival/` et marche dans chaque lieu sans réglage.

| Pour | Où |
| --- | --- |
| Régler la saturation ou les lumières d'un endroit | Constantes en haut de [colours.js](../../src/revival/colours.js) |
| Régler la portée ou la vitesse du changement | Constantes en haut de [life.js](../../src/revival/life.js) |
| Ajouter un effet (oiseaux, fleurs, musique…) | Un fichier, une ligne dans `EFFECTS` ([index.js](../../src/revival/index.js)) |
| Ajouter des habitants à un lieu | `walks` dans la description du lieu ([places/index.js](../../src/places/index.js)) |
| Changer l'allure des habitants | [looks.js](../../src/revival/looks.js) |
| Allumer une matière du décor quand son endroit revit | `userData: { glow: couleur }` sur la matière |
| Faire compter une nouvelle sorte de travail | `get chores()` dans son système : `[{ position, isDone() }]` |

- Les matières du décor sont remplacées par des copies propres au lieu ([colours.js](../../src/revival/colours.js)) : après sa construction, modifier `mesh.material`, jamais `materials`.
- Les habitants n'ont qu'une ombre de contact : les ombres de la ville ne sont recalculées que quand un objet disparaît, et les refaire à chaque frame coûterait cher.
