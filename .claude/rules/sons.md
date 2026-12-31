---
paths:
  - "src/audio.js"
  - "src/rewards.js"
  - "src/volume.*"
  - "src/sounds/**"
  - "CREDITS.md"
---

# Sons

- Les sons sont dans `src/sounds/`, lus par [src/audio.js](../../src/audio.js). Le réglage du volume est dans `src/volume.js`.
- Le son d'un outil se déclare dans son fichier (`sound`, dans `src/tools/`), pas dans `src/audio.js`.
- Le son d'un travail fini se déclare dans le fichier de cette sorte de travail (`sound`, dans `src/contracts/tasks/`).
- Un autre son de récompense (contrat terminé, achat, objet trouvé…) = une entrée dans `REWARDS` ([src/rewards.js](../../src/rewards.js)) : ses sons et l'événement qui les déclenche. Ni `main.js` ni `audio.js` ne changent, sauf si l'événement vient d'un nouvel objet à passer à `listen`.
- Un son bref se joue avec `sounds.playOnce(son)`. On l'entend aussi dans les menus, contrairement à l'ambiance et aux outils.
- Uniquement des sons CC0, chacun crédité dans [CREDITS.md](../../CREDITS.md) : `npm test` le vérifie.
