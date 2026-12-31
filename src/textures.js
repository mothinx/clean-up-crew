import * as THREE from 'three';
import { createRandom } from './random.js';

// Toutes les textures sont dessinées par le code : aucun fichier image à charger.
const SIZE = 512;
const random = createRandom(7);

const shade = ([r, g, b], amount) =>
  `rgb(${[r, g, b].map((c) => Math.max(0, Math.min(255, Math.round(c + amount)))).join(',')})`;

function grain(ctx, strength) {
  const image = ctx.getImageData(0, 0, SIZE, SIZE);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = (random() - 0.5) * strength;
    image.data[i] += n;
    image.data[i + 1] += n;
    image.data[i + 2] += n;
  }
  ctx.putImageData(image, 0, 0);
}

// Grandes nuances irrégulières, répétées aux bords pour que la texture boucle sans couture.
function patches(ctx, count, radius, alpha) {
  for (let i = 0; i < count; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const r = radius * (0.5 + random());
    const tone = random() < 0.5 ? 0 : 255;
    for (const ox of [-SIZE, 0, SIZE]) {
      for (const oy of [-SIZE, 0, SIZE]) {
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, `rgba(${tone},${tone},${tone},${alpha})`);
        g.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, SIZE, SIZE);
      }
    }
  }
}

function tiles(ctx, columns, rows, color, { joint, gap, offset = 0, variation }) {
  ctx.fillStyle = shade(joint, 0);
  ctx.fillRect(0, 0, SIZE, SIZE);
  const w = SIZE / columns;
  const h = SIZE / rows;
  for (let row = 0; row < rows; row++) {
    const shift = (row % 2) * offset * w;
    for (let col = 0; col < columns; col++) {
      ctx.fillStyle = shade(color, (random() - 0.5) * variation);
      const x = col * w + shift;
      ctx.fillRect(x + gap / 2, row * h + gap / 2, w - gap, h - gap);
      if (x + w > SIZE) ctx.fillRect(x - SIZE + gap / 2, row * h + gap / 2, w - gap, h - gap);
    }
  }
}

const PAINTERS = {
  asphalt(ctx) {
    ctx.fillStyle = '#54575a';
    ctx.fillRect(0, 0, SIZE, SIZE);
    patches(ctx, 10, 130, 0.07);
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = `rgba(${random() < 0.5 ? '190,190,190' : '20,20,20'},.35)`;
      ctx.fillRect(random() * SIZE, random() * SIZE, 2, 2);
    }
    grain(ctx, 26);
  },
  paving(ctx) {
    tiles(ctx, 4, 4, [146, 147, 146], { joint: [92, 93, 92], gap: 5, variation: 22 });
    patches(ctx, 6, 120, 0.05);
    grain(ctx, 20);
  },
  grass(ctx) {
    ctx.fillStyle = '#6a7358';
    ctx.fillRect(0, 0, SIZE, SIZE);
    patches(ctx, 12, 110, 0.08);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 7000; i++) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      ctx.strokeStyle = shade([104, 113, 84], (random() - 0.5) * 60);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (random() - 0.5) * 7, y - 4 - random() * 8);
      ctx.stroke();
    }
  },
  brick(ctx) {
    tiles(ctx, 8, 24, [139, 98, 86], { joint: [128, 124, 118], gap: 4, offset: 0.5, variation: 34 });
    grain(ctx, 22);
  },
  greyBrick(ctx) {
    tiles(ctx, 8, 24, [134, 132, 130], { joint: [98, 97, 96], gap: 4, offset: 0.5, variation: 30 });
    grain(ctx, 22);
  },
  plaster(ctx) {
    ctx.fillStyle = '#b9b5aa';
    ctx.fillRect(0, 0, SIZE, SIZE);
    patches(ctx, 14, 120, 0.05);
    grain(ctx, 24);
  },
  concrete(ctx) {
    tiles(ctx, 1, 1, [140, 142, 143], { joint: [100, 102, 103], gap: 6, variation: 0 });
    patches(ctx, 14, 110, 0.07);
    grain(ctx, 20);
  },
  roof(ctx) {
    tiles(ctx, 8, 8, [84, 82, 86], { joint: [48, 47, 50], gap: 5, offset: 0.5, variation: 26 });
    grain(ctx, 18);
  },
  wood(ctx) {
    tiles(ctx, 4, 1, [104, 84, 66], { joint: [58, 46, 36], gap: 5, variation: 18 });
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(40,28,18,${0.05 + random() * 0.12})`;
      ctx.fillRect(random() * SIZE, 0, 1 + random() * 2, SIZE);
    }
  },
};

/** Texture répétée tous les `metres` mètres (les UV de la ville sont en mètres). */
export function createTexture(name, metres, anisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  PAINTERS[name](canvas.getContext('2d', { willReadFrequently: true }));
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.setScalar(1 / metres);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}
