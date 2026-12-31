---
paths:
  - "src/places/**"
  - "src/contracts/**"
---

# Lieux des contrats

- Pour ajouter un lieu, créer son dossier (ou fichier) dans `src/places/` et ajouter une ligne à `PLACES` dans [src/places/index.js](../../src/places/index.js), qui décrit ce qu'un lieu doit fournir. Un contrat y va avec `place: 'id'`. Ne pas modifier `main.js` ni les fonctionnalités : elles reçoivent le lieu par `enter(lieu)`.
- Un lieu est construit à sa première visite, dans sa propre scène ([src/places/worlds.js](../../src/places/worlds.js)). Réutiliser les matières du quartier (`materials`) avant d'en créer.
- `npm test` contrôle chaque lieu et les taches de ses contrats, avec les formes de `shape()`.
- Mesurer un lieu : `?perf&lieu=id`.
- Murs percés, boîtes et pièces fusionnées par matière : [src/geometry.js](../../src/geometry.js). La ruelle (`src/places/alley/`) se modifie dans son plan, [plan.js](../../src/places/alley/plan.js) : façades, portes, fenêtres et objets y sont des listes. Un nouvel objet à poser est un modèle de plus dans `props.js`.
