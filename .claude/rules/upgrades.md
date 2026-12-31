---
paths:
  - "src/upgrades/**"
---

# Upgrades

- Pour ajouter un upgrade ou un niveau, compléter `UPGRADES` dans [src/upgrades/catalogue.js](../../src/upgrades/catalogue.js), qui décrit chaque champ. Le magasin et le van lisent cette liste. Ce fichier n'importe rien.
- Le reste du jeu demande ses réglages à `Equipment` ([src/upgrades/equipment.js](../../src/upgrades/equipment.js)), jamais aux outils directement : `equipment.tool(id)`, `equipment.bagSize(base)`.
- Une tache tenace a un `level` (1 ou 2). Ne jamais exiger le niveau 3, et garder toujours un contrat sans tache tenace : le joueur doit pouvoir gagner de quoi avancer.
