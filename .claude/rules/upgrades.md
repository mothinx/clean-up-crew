---
paths:
  - "src/upgrades/**"
---

# Upgrades

- Prix, textes, niveaux et effets se règlent dans `UPGRADES` ([src/upgrades/catalogue.js](../../src/upgrades/catalogue.js)). Le magasin et le van lisent cette liste : un upgrade de plus = une entrée de plus, sans autre changement.
- Un nouveau type d'effet (vitesse de marche, saut…) = une ligne dans `EFFECTS` ([src/upgrades/effects.js](../../src/upgrades/effects.js)), puis `equipment.stat(nom, base)` là où le jeu utilise cette valeur.
- Le jeu ne nomme jamais un upgrade : il demande ses réglages à `Equipment` ([src/upgrades/equipment.js](../../src/upgrades/equipment.js)).
- Une tache tenace a un `level`, comparé à l'effet `power` de son outil. Garder toujours un contrat sans tache tenace : le joueur doit pouvoir gagner de quoi avancer.
