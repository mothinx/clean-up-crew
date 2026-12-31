---
paths:
  - "src/base/**"
  - "src/upgrades/catalogue.js"
  - "src/contracts/index.js"
---

# Base : le van et le magasin

- La base est un lieu à part, avec sa propre scène ([src/base/base.js](../../src/base/base.js)) : elle ne coûte rien pendant un contrat. Le changement de lieu est `goTo` dans [src/main.js](../../src/main.js).
- **Ajouter un upgrade** : une entrée dans le catalogue suffit. Son rayon, sa place dans le van et ses étiquettes se créent seuls, et le magasin s'allonge. Il s'affiche comme un carton tant qu'il n'a pas de modèle : créer un fichier dans [src/base/products/](../../src/base/products/) et ajouter son id à `MODELS`.
- **Changer un prix, un texte ou le nombre de niveaux** : seulement dans le catalogue.
- **Ajouter un contrat** : il apparaît seul sur le tableau du van, six par page.
- **Ajouter un objet qu'on vise avec E** : une station `{ box, indoor, describe, act }` dans la liste `stations` de `base.js`, décrite dans [src/base/stations.js](../../src/base/stations.js).
- Les positions et les obstacles sont dans [src/base/plan.js](../../src/base/plan.js), sans 3D, et vérifiés par `test/base.test.js`.
- Dans l'image du van ([src/base/vanPaint.js](../../src/base/vanPaint.js)), un pixel transparent est un vrai trou dans la tôle.
