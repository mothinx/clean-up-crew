import * as THREE from 'three';
import { createRandom } from './random.js';

// Textures des maisons, calculées pixel par pixel : une couleur et un relief dessinés ensemble,
// pour que les joints, les tuiles et le grain accrochent vraiment la lumière.
const random = createRandom(23);
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smooth = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

// Bruit doux qui boucle sans couture : u et v vont de 0 à 1 sur la texture entière.
const NOISE = 256;
const noiseTable = createNoise();

function createNoise() {
  const table = new Float32Array(NOISE * NOISE);
  let total = 0;
  for (let cells = 8, weight = 1; cells <= 128; cells *= 2, weight *= 0.55) {
    const lattice = Float32Array.from({ length: cells * cells }, () => random());
    const step = cells / NOISE;
    for (let y = 0; y < NOISE; y++) {
      const y0 = Math.floor(y * step);
      const fy = smooth(0, 1, y * step - y0);
      const y1 = (y0 + 1) % cells;
      for (let x = 0; x < NOISE; x++) {
        const x0 = Math.floor(x * step);
        const fx = smooth(0, 1, x * step - x0);
        const x1 = (x0 + 1) % cells;
        const top = lattice[y0 * cells + x0] * (1 - fx) + lattice[y0 * cells + x1] * fx;
        const bottom = lattice[y1 * cells + x0] * (1 - fx) + lattice[y1 * cells + x1] * fx;
        table[y * NOISE + x] += (top * (1 - fy) + bottom * fy) * weight;
      }
    }
    total += weight;
  }
  return table.map((value) => value / total);
}

/** Bruit entre 0 et 1. `scale` doit être entier pour que la texture boucle. */
function noise(u, v, scale = 1) {
  const x = u * scale * NOISE;
  const y = v * scale * NOISE;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const at = (i, j) => noiseTable[(j & (NOISE - 1)) * NOISE + (i & (NOISE - 1))];
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * (x - x0);
  const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * (x - x0);
  return top + (bottom - top) * (y - y0);
}

// Chaque peintre reçoit (u, v) et remplit `out` : rouge, vert, bleu (0 à 255) et hauteur en millimètres.

function bricks({ metres, columns, rows, palette, mortar }) {
  const tones = Array.from({ length: columns * rows }, () => {
    const base = palette[Math.floor(random() * palette.length)];
    const light = 0.9 + random() * 0.2;
    return base.map((channel) => channel * light);
  });
  const width = (metres / columns) * 1000;
  const height = (metres / rows) * 1000;
  return (u, v, out) => {
    // Arêtes légèrement irrégulières.
    const wobble = (noise(u, v, 4) - 0.5) * 5;
    const row = Math.floor(v * rows);
    const x = u * columns + (row % 2) * 0.5;
    const column = Math.floor(x) % columns;
    const fx = (x - Math.floor(x)) * width;
    const fy = (v * rows - row) * height;
    const edge = Math.min(fx, width - fx, fy, height - fy) + wobble;
    const face = smooth(3.5, 7.5, edge);
    const grain = noise(u, v, 8) - 0.5;
    const cloud = noise(u, v, 2) - 0.5;
    const tone = tones[row * columns + column];
    const light = 1 + grain * 0.35 + cloud * 0.25;
    const joint = 1 + grain * 0.3;
    for (let i = 0; i < 3; i++) out[i] = mortar[i] * joint * (1 - face) + tone[i] * light * face;
    out[3] = face * 5 + grain * (face ? 2.5 : 1.5);
  };
}

const PAINTERS = {
  brick: {
    metres: 2.7,
    size: 1024,
    paint: bricks({
      metres: 2.7,
      columns: 12,
      rows: 36,
      palette: [[150, 88, 70], [142, 82, 66], [160, 98, 76], [134, 76, 64], [148, 92, 78], [112, 70, 62]],
      mortar: [158, 151, 140],
    }),
  },
  greyBrick: {
    metres: 2.7,
    size: 1024,
    paint: bricks({
      metres: 2.7,
      columns: 12,
      rows: 36,
      palette: [[146, 141, 132], [140, 136, 128], [152, 145, 133], [132, 129, 124], [143, 136, 126], [122, 119, 115]],
      mortar: [168, 164, 155],
    }),
  },
  plaster: {
    metres: 3,
    size: 1024,
    paint(u, v, out) {
      const bumps = noise(u, v, 7);
      const fine = noise(v, u, 16);
      const cloud = noise(u, v, 1) - 0.5;
      const tone = 214 * (1 + cloud * 0.07 + (bumps - 0.5) * 0.07 + (fine - 0.5) * 0.06);
      out[0] = tone;
      out[1] = tone * 0.985;
      out[2] = tone * 0.95;
      out[3] = smooth(0.35, 0.7, bumps) * 3 + fine * 1.5;
    },
  },
  // Gris clair neutre : la teinte de chaque toit vient des couleurs de sommets.
  roof: {
    metres: 2.4,
    size: 1024,
    paint: (() => {
      const columns = 10;
      const rows = 8;
      const tones = Array.from({ length: columns * rows }, () => 0.8 + random() * 0.32);
      return (u, v, out) => {
        const y = v * rows;
        const row = Math.floor(y);
        const x = u * columns + (row % 2) * 0.5;
        const column = Math.floor(x) % columns;
        const fx = x - Math.floor(x);
        const side = Math.min(fx, 1 - fx);
        // v monte vers le faîtage : le bas de chaque tuile recouvre la rangée du dessous.
        const fy = y - row + (noise(u, v, 2) - 0.5) * 0.04;
        const lip = smooth(0, 0.05, fy);
        const gap = smooth(0.008, 0.035, side);
        const shadow = 1 - 0.55 * smooth(0.86, 1, fy);
        const grain = noise(u, v, 8) - 0.5;
        const cloud = noise(u, v, 1) - 0.5;
        const tone = 200 * tones[row * columns + column] * (1 + grain * 0.3 + cloud * 0.25)
          * shadow * (0.45 + 0.55 * gap) * (0.7 + 0.3 * lip);
        out[0] = out[1] = out[2] = tone;
        out[3] = (1 - fy) * 16 * lip * gap + grain * 2;
      };
    })(),
  },
  stone: {
    metres: 1.5,
    size: 512,
    paint(u, v, out) {
      const grain = noise(u, v, 6);
      const cloud = noise(u, v, 1) - 0.5;
      const tone = 206 * (1 + (grain - 0.5) * 0.14 + cloud * 0.1);
      out[0] = tone;
      out[1] = tone * 0.98;
      out[2] = tone * 0.94;
      out[3] = grain * 3;
    },
  },
  // Peinture sur bois ou métal : presque lisse, avec un léger veinage vertical.
  paint: {
    metres: 1,
    size: 512,
    paint(u, v, out) {
      const vein = noise(u * 6, v, 1) - 0.5;
      const tone = 238 * (1 + vein * 0.04 + (noise(u, v, 2) - 0.5) * 0.04);
      out[0] = out[1] = out[2] = tone;
      out[3] = vein * 0.4;
    },
  },
};

function toTexture(canvas, metres, anisotropy) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.setScalar(1 / metres);
  texture.anisotropy = anisotropy;
  return texture;
}

function createCanvas(width, height, image) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  if (image) canvas.getContext('2d').putImageData(image, 0, 0);
  return canvas;
}

/** Couleur et relief d'un matériau, à passer tels quels à MeshStandardMaterial. UV en mètres. */
export function createSurface(name, anisotropy) {
  const { metres, size, paint } = PAINTERS[name];
  const color = new ImageData(size, size);
  const normal = new ImageData(size, size);
  const heights = new Float32Array(size * size);
  const out = [0, 0, 0, 0];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      paint((x + 0.5) / size, 1 - (y + 0.5) / size, out); // v = 0 en bas de l'image
      color.data.set(out, i * 4);
      color.data[i * 4 + 3] = 255;
      heights[i] = out[3];
    }
  }
  // Pente du relief entre pixels voisins, en bouclant aux bords.
  const pitch = ((metres * 1000) / size) * 2;
  const mask = size - 1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (heights[y * size + ((x + 1) & mask)] - heights[y * size + ((x - 1) & mask)]) / pitch;
      const dy = (heights[((y - 1) & mask) * size + x] - heights[((y + 1) & mask) * size + x]) / pitch;
      const length = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      normal.data[i] = (-dx / length) * 127.5 + 127.5;
      normal.data[i + 1] = (-dy / length) * 127.5 + 127.5;
      normal.data[i + 2] = 127.5 / length + 127.5;
      normal.data[i + 3] = 255;
    }
  }
  const map = toTexture(createCanvas(size, size, color), metres, anisotropy);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, normalMap: toTexture(createCanvas(size, size, normal), metres, anisotropy) };
}

/** Quatre intérieurs vus à travers une fenêtre, sur une grille de 2 × 2. */
export function createInteriors(anisotropy) {
  const CELL = 256;
  const canvas = createCanvas(CELL * 2, CELL * 2);
  const ctx = canvas.getContext('2d');

  const curtain = (x, width, [r, g, b]) => {
    for (let i = 0; i < width; i++) {
      const fold = 0.62 + 0.3 * Math.sin(i * 0.42 + Math.sin(i * 0.11) * 2);
      ctx.fillStyle = `rgb(${(r * fold) | 0},${(g * fold) | 0},${(b * fold) | 0})`;
      ctx.fillRect(x + i, 0, 1, CELL);
    }
  };
  const rooms = [
    () => { curtain(0, 62, [168, 160, 144]); curtain(CELL - 62, 62, [168, 160, 144]); },
    () => {
      for (let y = 0; y < 150; y += 9) {
        ctx.fillStyle = '#8f8c84';
        ctx.fillRect(0, y, CELL, 7);
        ctx.fillStyle = '#5b5a57';
        ctx.fillRect(0, y + 5, CELL, 2);
      }
    },
    () => { curtain(0, 96, [120, 132, 140]); curtain(CELL - 40, 40, [120, 132, 140]); },
    () => {
      curtain(0, 34, [150, 122, 104]);
      curtain(CELL - 34, 34, [150, 122, 104]);
      ctx.fillStyle = '#4a3a30';
      ctx.fillRect(150, 205, 34, 51);
      ctx.fillStyle = '#2f3f2a';
      for (let i = 0; i < 26; i++) {
        ctx.beginPath();
        ctx.ellipse(167 + (random() - 0.5) * 60, 175 + (random() - 0.5) * 62, 13, 5, random() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  ];
  rooms.forEach((furnish, index) => {
    ctx.save();
    ctx.translate((index % 2) * CELL, Math.floor(index / 2) * CELL);
    ctx.beginPath();
    ctx.rect(0, 0, CELL, CELL);
    ctx.clip();
    const depth = ctx.createLinearGradient(0, 0, 0, CELL);
    depth.addColorStop(0, '#15181b');
    depth.addColorStop(1, '#2b2c2c');
    ctx.fillStyle = depth;
    ctx.fillRect(0, 0, CELL, CELL);
    furnish();
    ctx.restore();
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

/** Ciel nuageux et toits d'en face, reflétés par les vitres. */
export function createReflection() {
  const width = 512;
  const height = 256;
  const image = new ImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const v = y / height;
      const cloud = noise(u, v * 0.5, 1);
      const roofs = 0.47 - 0.05 * smooth(0.45, 0.55, noise(u, 0.3, 1)) - 0.02 * noise(u, 0.7, 2);
      const sky = 150 + 90 * smooth(0.3, 0.7, cloud);
      const tone = v < roofs ? sky : 70 - 20 * smooth(0.5, 1, v);
      image.data.set([tone * 0.95, tone * 0.98, tone, 255], (y * width + x) * 4);
    }
  }
  const texture = new THREE.CanvasTexture(createCanvas(width, height, image));
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
