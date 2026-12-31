---
paths:
  - "src/stain*.js"
  - "src/stainTypes/**"
---

# Taches

- Les taches à nettoyer sont dans les contrats ([src/contracts/](../../src/contracts/)).
- Pour ajouter une sorte de tache : un fichier dans `src/stainTypes/` (noms, outil, dessin), une ligne dans `STAIN_TYPES` de [src/stainTypes/index.js](../../src/stainTypes/index.js), qui décrit les champs, et sa paie dans [src/balance.js](../../src/balance.js). Rien d'autre à changer.
- Les outils de dessin communs sont dans [brushes.js](../../src/stainTypes/brushes.js). Un graffiti n'utilise que les lettres de `LETTERS` (graffiti.js), à compléter au besoin.
- Des morceaux qui partent d'un coup (éclats, chewing-gums) gardent la même résistance sur toute leur surface : voir `createPieces`.
