---
paths:
  - "src/tools/**"
  - "src/effects.js"
  - "src/cleaning.js"
---

# Outils

- Un fichier par outil dans `src/tools/` : réglages, modèle, mouvement, particules et son. Pour en ajouter un, créer son fichier et ajouter une ligne à `TOOLS` dans [src/tools/index.js](../../src/tools/index.js), qui décrit ce qu'un outil doit fournir. Sa touche se règle dans [src/input.js](../../src/input.js).
- Les pièces communes sont dans `parts.js`, les matières dans `materials.js`, leur dessin dans `textures.js`. Fusionner les pièces d'une même matière avec `merged` : un draw call par matière.
- `src/tools/view.js` tient l'outil en main et ne connaît aucun outil par son nom.
