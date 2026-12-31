import { createRandom } from '../random.js';

// Outils de dessin communs à toutes les sortes de taches.
/** Côté de l'image d'une tache, en pixels. */
export const SIZE = 512;
export const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (from, to, x) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;
export const mixColor = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const css = ([r, g, b], alpha = 1) => `rgba(${r | 0},${g | 0},${b | 0},${alpha})`;

// Bruits calculés une seule fois, sans couture : chaque tache les lit à un décalage différent.
function fractalNoise(cells, octaves, random) {
  const out = new Float32Array(SIZE * SIZE);
  let total = 0;
  for (let octave = 0, amplitude = 1; octave < octaves; octave++, amplitude /= 2) {
    const n = cells << octave;
    const grid = Float32Array.from({ length: n * n }, random);
    const step = n / SIZE;
    total += amplitude;
    for (let y = 0; y < SIZE; y++) {
      const gy = Math.floor(y * step);
      const ty = smooth(0, 1, y * step - gy);
      const row = gy * n;
      const next = ((gy + 1) % n) * n;
      for (let x = 0; x < SIZE; x++) {
        const gx = Math.floor(x * step);
        const tx = smooth(0, 1, x * step - gx);
        const right = (gx + 1) % n;
        out[y * SIZE + x] += amplitude * mix(
          mix(grid[row + gx], grid[row + right], tx), mix(grid[next + gx], grid[next + right], tx), ty);
      }
    }
  }
  // Étalé autour de 0,5 : la somme d'octaves reste sinon trop près de la moyenne.
  for (let i = 0; i < out.length; i++) out[i] = clamp((out[i] / total - 0.5) * 1.7 + 0.5);
  return out;
}

// Petits dômes serrés, comme des coussins de mousse : 1 au centre, 0 entre deux.
function cushionNoise(cells, random) {
  const out = new Float32Array(SIZE * SIZE);
  const px = Float32Array.from({ length: cells * cells }, random);
  const py = Float32Array.from({ length: cells * cells }, random);
  const cell = SIZE / cells;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const cx = Math.floor(x / cell);
      const cy = Math.floor(y / cell);
      let nearest = 9;
      for (let j = cy - 1; j <= cy + 1; j++) {
        for (let i = cx - 1; i <= cx + 1; i++) {
          const k = ((j + cells) % cells) * cells + ((i + cells) % cells);
          const dx = i + px[k] - x / cell;
          const dy = j + py[k] - y / cell;
          nearest = Math.min(nearest, dx * dx + dy * dy);
        }
      }
      out[y * SIZE + x] = clamp(1 - nearest);
    }
  }
  return out;
}

let noises;
export function getNoises() {
  if (!noises) {
    const random = createRandom(41);
    noises = {
      large: fractalNoise(5, 5, random),
      fine: fractalNoise(64, 3, random),
      cushions: cushionNoise(34, random),
    };
  }
  return noises;
}

/** Lit un bruit à un décalage tiré au hasard. */
export function sampler(noise, random) {
  const ox = Math.floor(random() * SIZE);
  const oy = Math.floor(random() * SIZE);
  return (x, y) => noise[((y + oy) & (SIZE - 1)) * SIZE + ((x + ox) & (SIZE - 1))];
}

export function createContext() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.lineCap = ctx.lineJoin = 'round';
  return ctx;
}

export const readPixels = (ctx) => ctx.getImageData(0, 0, SIZE, SIZE).data;

/** Appelle `pixel(i, x, y, nx, ny, border)` ; nx et ny vont de -1 à 1, border tombe à 0 au bord de l'image. */
export function eachPixel(pixel) {
  for (let y = 0; y < SIZE; y++) {
    const ny = (y + 0.5) / SIZE * 2 - 1;
    for (let x = 0; x < SIZE; x++) {
      const nx = (x + 0.5) / SIZE * 2 - 1;
      pixel(y * SIZE + x, x, y, nx, ny, smooth(1, 0.86, Math.max(Math.abs(nx), Math.abs(ny))));
    }
  }
}

export function setColor(layers, i, color, alpha) {
  layers.color[i * 4] = color[0];
  layers.color[i * 4 + 1] = color[1];
  layers.color[i * 4 + 2] = color[2];
  layers.color[i * 4 + 3] = alpha * 255;
}

/**
 * Deux dessins des mêmes morceaux (éclats, chewing-gums) : `color`, et `relief` où rouge = relief et vert = résistance.
 * `moveTo` place les deux ; `read()` donne une fonction qui lit le pixel `i`.
 */
export function createPieces() {
  const color = createContext();
  const relief = createContext();
  return {
    color,
    relief,
    moveTo(x, y, angle) {
      for (const ctx of [color, relief]) {
        ctx.setTransform(1, 0, 0, 1, x, y);
        ctx.rotate(angle);
      }
    },
    read() {
      const colors = readPixels(color);
      const levels = readPixels(relief);
      return (i) => {
        const j = i * 4;
        return {
          color: [colors[j], colors[j + 1], colors[j + 2]],
          alpha: colors[j + 3] / 255,
          height: levels[j] / 255,
          resist: levels[j + 1] / 255,
          solid: levels[j + 3] / 255,
        };
      };
    },
  };
}
