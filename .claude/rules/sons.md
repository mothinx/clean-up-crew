---
paths:
  - "src/audio.js"
  - "src/volume.*"
  - "src/sounds/**"
  - "CREDITS.md"
---

# Sons

- Les sons sont dans `src/sounds/`, lus par [src/audio.js](../../src/audio.js). Le réglage du volume est dans `src/volume.js`.
- Le son d'un outil se déclare dans son fichier (`sound`, dans `src/tools/`), pas dans `src/audio.js`.
- Uniquement des sons CC0, chacun crédité dans [CREDITS.md](../../CREDITS.md) : `npm test` le vérifie.
