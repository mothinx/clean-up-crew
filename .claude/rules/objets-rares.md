---
paths:
  - "src/finds/**"
---

# Objets rares

- Un fichier par objet dans `src/finds/`. Pour en ajouter un, créer son fichier et ajouter une ligne à `FINDS` dans [src/finds/index.js](../../src/finds/index.js), qui décrit ses champs. Son prix est dans son fichier (`reward`) ; celui d'un objet déjà trouvé est dans [src/balance.js](../../src/balance.js).
- Les cachettes sont dans chaque contrat, `hidingSpots` : [x, z]. Un contrat sans cachette n'a pas d'objet rare. `npm test` vérifie qu'elles sont accessibles et loin des détritus, dans le lieu du contrat.
- Les modèles se construisent avec [src/finds/parts.js](../../src/finds/parts.js), face vers +Z, en vraies dimensions (en mètres).
- [src/finds/hunt.js](../../src/finds/hunt.js) ne connaît ni l'argent ni la page : il prévient par `onFound(find)`. L'annonce et la collection sont dans `display.js`.
