import { createRandom } from './random.js';
import { SIZE } from './stainTypes/brushes.js';
import { STAIN_TYPES } from './stainTypes/index.js';

/** Côté du masque de nettoyage : plus petit que l'image, car il est renvoyé à la carte graphique à chaque coup d'outil. */
export const MASK_SIZE = 256;

// Rouge et vert : pente du relief. Bleu : résistance. Alpha : rugosité.
function packDetail({ height, resist, rough }, bump) {
  const detail = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    const up = Math.max(0, y - 1) * SIZE;
    const down = Math.min(SIZE - 1, y + 1) * SIZE;
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x;
      const dx = (height[y * SIZE + Math.min(SIZE - 1, x + 1)] - height[y * SIZE + Math.max(0, x - 1)]) * bump;
      const dy = (height[down + x] - height[up + x]) * bump;
      const scale = 127.5 / Math.sqrt(dx * dx + dy * dy + 1);
      detail[i * 4] = 127.5 - dx * scale;
      detail[i * 4 + 1] = 127.5 + dy * scale;
      detail[i * 4 + 2] = resist[i] * 255;
      detail[i * 4 + 3] = rough[i] * 255;
    }
  }
  return detail;
}

// Alpha : saleté restante, effacée par l'outil. Rouge : la même au départ, pour connaître la part enlevée.
function createMask(color) {
  const mask = new Uint8Array(MASK_SIZE * MASK_SIZE * 4);
  const step = SIZE / MASK_SIZE;
  for (let y = 0; y < MASK_SIZE; y++) {
    for (let x = 0; x < MASK_SIZE; x++) {
      let sum = 0;
      for (let j = 0; j < step; j++) {
        for (let k = 0; k < step; k++) sum += color[((y * step + j) * SIZE + x * step + k) * 4 + 3];
      }
      const i = (y * MASK_SIZE + x) * 4;
      mask[i] = mask[i + 3] = Math.round(sum / (step * step));
    }
  }
  return mask;
}

/** Dessine une tache. Même graine, même dessin. `tag` : texte et couleur d'un graffiti. */
export function paintStain(type, seed, tag) {
  const layers = {
    color: new Uint8ClampedArray(SIZE * SIZE * 4),
    height: new Float32Array(SIZE * SIZE),
    resist: new Float32Array(SIZE * SIZE),
    rough: new Float32Array(SIZE * SIZE),
  };
  const { paint, bump } = STAIN_TYPES[type];
  paint(layers, createRandom(seed), tag);
  return {
    size: SIZE,
    color: new Uint8Array(layers.color.buffer),
    detail: packDetail(layers, bump),
    mask: createMask(layers.color),
  };
}
