import * as THREE from 'three';
import { createRandom } from './random.js';

// Matières de la rue. Chaque painter remplit une couleur, un relief et une rugosité ;
// la carte de normales est calculée à partir du relief. Tout boucle sans couture.

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smooth = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** Bruit fractal bouclé, entre 0 et 1. `cells` : nombre de grosses taches sur la largeur. */
function noise(size, random, cells, octaves = 4) {
  const out = new Float32Array(size * size);
  let total = 0;
  for (let octave = 0, n = cells, weight = 1; octave < octaves && n <= size; octave++, n *= 2, weight /= 2) {
    const grid = new Float32Array(n * n);
    for (let i = 0; i < grid.length; i++) grid[i] = random();
    total += weight;
    // Case, case suivante et mélange adouci : les mêmes pour les lignes et les colonnes.
    const cell = new Uint16Array(size);
    const next = new Uint16Array(size);
    const blend = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      const at = (i * n) / size;
      cell[i] = Math.floor(at);
      next[i] = (cell[i] + 1) % n;
      blend[i] = (at - cell[i]) ** 2 * (3 - 2 * (at - cell[i]));
    }
    const line = new Float32Array(n);
    for (let y = 0, i = 0; y < size; y++) {
      const top = cell[y] * n;
      const bottom = next[y] * n;
      for (let c = 0; c < n; c++) line[c] = (grid[top + c] + (grid[bottom + c] - grid[top + c]) * blend[y]) * weight;
      for (let x = 0; x < size; x++, i++) {
        const left = line[cell[x]];
        out[i] += left + (line[next[x]] - left) * blend[x];
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

class Surface {
  constructor(size, seed) {
    this.size = size;
    this.random = createRandom(seed);
    this.color = new Float32Array(size * size * 3);
    this.height = new Float32Array(size * size);
    this.rough = new Float32Array(size * size).fill(0.9);
  }

  noise(cells, octaves) {
    return noise(this.size, this.random, cells, octaves);
  }

  set(i, r, g, b) {
    this.color[i * 3] = r;
    this.color[i * 3 + 1] = g;
    this.color[i * 3 + 2] = b;
  }

  scale(i, factor) {
    for (let c = i * 3; c < i * 3 + 3; c++) this.color[c] *= factor;
  }

  /** Appelle `paint(i, x, y)` pour chaque pixel. La ligne 0 est en bas de la texture. */
  each(paint) {
    const { size } = this;
    for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) paint(i, x, y);
  }

  /** Disque bouclé aux bords : `paint(i, d)` avec d de 0 (centre) à 1 (bord). */
  disc(cx, cy, radius, paint) {
    const { size } = this;
    for (let y = Math.ceil(cy - radius); y <= cy + radius; y++) {
      for (let x = Math.ceil(cx - radius); x <= cx + radius; x++) {
        const d = Math.hypot(x - cx, y - cy) / radius;
        if (d <= 1) paint(((y + size) % size) * size + ((x + size) % size), d);
      }
    }
  }
}

const PAINTERS = {
  // Enrobé : liant sombre et gravillons serrés.
  asphalt(s) {
    const { size, random } = s;
    const wide = s.noise(4, 5);
    s.each((i) => {
      const tone = 70 + wide[i] * 18;
      s.set(i, tone, tone + 2, tone + 5);
    });
    for (let n = 0; n < size * size * 0.05; n++) {
      const radius = 1.3 + random() ** 2 * 3.2;
      const tone = 88 + random() * 28 + (random() < 0.04 ? 24 : 0);
      const warm = (random() - 0.75) * 8;
      const top = 0.4 + random() * 0.6;
      s.disc(random() * size, random() * size, radius, (i, d) => {
        const dome = top * (1 - d * d * 0.7);
        if (dome < s.height[i]) return;
        const light = 0.78 + 0.22 * (1 - d);
        s.height[i] = dome;
        s.set(i, (tone + warm) * light, tone * light, (tone - warm) * light);
        s.rough[i] = 0.82 + wide[i] * 0.14;
      });
    }
    return 1.6;
  },

  // Dalles de béton : 4 × 4 par texture, bords usés, joints sales.
  paving(s) {
    const { size, random } = s;
    const cell = size / 4;
    const slabs = Array.from({ length: 16 }, () => ({
      tone: 132 + random() * 26, warm: random() * 8, tiltX: random() - 0.5, tiltY: random() - 0.5,
    }));
    const wide = s.noise(3, 5);
    const fine = s.noise(128, 3);
    const chips = s.noise(24, 4);
    const moss = s.noise(5, 4);
    s.each((i, x, y) => {
      const slab = slabs[Math.floor(y / cell) * 4 + Math.floor(x / cell)];
      const dx = Math.min(x % cell, cell - (x % cell));
      const dy = Math.min(y % cell, cell - (y % cell));
      const edge = Math.min(dx, dy) - smooth(0.6, 0.85, chips[i]) * 9;
      const inside = smooth(2, 6, edge);
      const grime = 0.86 + 0.14 * smooth(2, 34, edge);
      const tone = (slab.tone + (wide[i] - 0.5) * 42 + (fine[i] - 0.5) * 44) * grime;
      const green = smooth(0.5, 0.68, moss[i]) * 26;
      const mix = (surface, joint) => joint + (surface - joint) * inside;
      s.set(i, mix(tone + slab.warm, 62), mix(tone + slab.warm * 0.6, 60 + green), mix(tone, 54));
      s.height[i] = inside * (3 + (slab.tiltX * (x % cell) + slab.tiltY * (y % cell)) / cell) + fine[i] * 0.7;
      s.rough[i] = 0.97 - inside * 0.12 - wide[i] * 0.1;
    });
    // Petits trous du béton.
    for (let n = 0; n < 1100; n++) {
      s.disc(random() * size, random() * size, 1 + random() * 1.8, (i, d) => {
        s.height[i] -= 0.9 * (1 - d);
        s.scale(i, 0.72 + d * 0.22);
      });
    }
    return 1.4;
  },

  // Pelouse vue de dessus : brins couchés dans tous les sens sur de la terre.
  grass(s) {
    const { size, random } = s;
    const wide = s.noise(4, 5);
    const dry = s.noise(6, 4);
    s.each((i) => {
      const light = 0.75 + wide[i] * 0.4;
      s.set(i, 58 * light, 54 * light, 38 * light);
      s.rough[i] = 0.95;
    });
    for (let n = 0; n < size * size * 0.075; n++) {
      let x = random() * size;
      let y = random() * size;
      const start = Math.floor(y) * size + Math.floor(x);
      const length = 9 + random() * 17;
      const angle = random() * Math.PI * 2;
      const bend = (random() - 0.5) * 0.09;
      const straw = clamp((dry[start] - 0.48) * 3.5) * random() + (random() < 0.05 ? 0.6 : 0);
      const light = 0.62 + random() * 0.45 + (wide[start] - 0.5) * 0.5;
      const top = 0.25 + (n / (size * size * 0.075)) * 0.6;
      for (let k = 0; k < length; k++) {
        x += Math.cos(angle + bend * k);
        y += Math.sin(angle + bend * k);
        const i = ((Math.floor(y) + size) % size) * size + ((Math.floor(x) + size) % size);
        const tip = 0.72 + (0.42 * k) / length;
        s.height[i] = top + (0.4 * k) / length;
        s.set(i, (84 + straw * 62) * light * tip, (104 + straw * 26) * light * tip, (56 + straw * 24) * light * tip);
      }
    }
    return 2;
  },

  // Mur d'enceinte, 4 m × 3 m : béton banché, coulures en haut, terre et mousse en bas.
  wall(s) {
    const { size, random } = s;
    const wide = s.noise(3, 6);
    const fine = s.noise(96, 3);
    const streaks = noise(size, random, 48, 3);
    s.each((i, x, y) => {
      const v = y / size;
      const run = streaks[x] * 0.7 + streaks[(Math.floor(y / 6) % size) * size + x] * 0.3;
      const drip = smooth(0.45, 0.75, run) * smooth(0.35, 1, v) * 0.3;
      const foot = smooth(0.16 + wide[i] * 0.16, 0, v);
      const lift = Math.min(Math.abs(v - 0.5), 1) * size < 1.6 ? 1 : 0; // Reprise de coffrage à mi-hauteur.
      const tone = (138 + (wide[i] - 0.5) * 58 + (fine[i] - 0.5) * 22) * (1 - drip) * (1 - lift * 0.22);
      s.set(i, tone * (1 - foot * 0.42), tone * (1 - foot * 0.34), tone * (0.97 - foot * 0.5));
      s.height[i] = fine[i] * 0.8 + wide[i] * 2 - lift * 1.4;
      s.rough[i] = 0.94 - drip * 0.3;
    });
    for (let n = 0; n < 700; n++) {
      s.disc(random() * size, random() * size, 1 + random() ** 3 * 4.5, (i, d) => {
        s.height[i] -= 1.6 * (1 - d);
        s.scale(i, 0.68 + d * 0.3);
      });
    }
    // Trous de coffrage.
    for (const u of [0.25, 0.75]) {
      for (const v of [0.25, 0.75]) {
        s.disc(u * size, v * size, 7, (i, d) => {
          s.height[i] -= 5 * smooth(1, 0.6, d);
          s.scale(i, 0.45 + 0.5 * smooth(0.6, 1, d));
        });
      }
    }
    return 1.2;
  },

  // Bordures et caniveaux : granit moucheté, une pierre par mètre.
  kerb(s) {
    const { size, random } = s;
    const wide = s.noise(3, 5);
    s.each((i, x) => {
      const grain = random();
      const joint = smooth(2.5, 5, Math.min(x, size - x));
      const speck = grain < 0.12 ? -34 : grain > 0.9 ? 24 : 0;
      const tone = (134 + (wide[i] - 0.5) * 60 + speck) * (0.45 + 0.55 * joint);
      s.set(i, tone, tone * 0.99, tone * 0.97);
      s.height[i] = joint * 2.5 + wide[i] + grain * 0.25;
      s.rough[i] = 0.86;
    });
    return 1.2;
  },

  // Allées de parc : sable stabilisé et petits graviers clairs.
  gravel(s) {
    const { size, random } = s;
    const wide = s.noise(3, 5);
    const fine = s.noise(64, 3);
    s.each((i) => {
      const tone = 0.84 + (wide[i] - 0.5) * 0.3 + (fine[i] - 0.5) * 0.35;
      s.set(i, 158 * tone, 143 * tone, 116 * tone);
      s.height[i] = fine[i] * 0.6;
      s.rough[i] = 0.96;
    });
    for (let n = 0; n < size * size * 0.02; n++) {
      const tone = 0.68 + random() * 0.55;
      const warm = random() * 14;
      s.disc(random() * size, random() * size, 0.9 + random() ** 2 * 2.4, (i, d) => {
        const light = tone * (1.04 - d * 0.3);
        s.set(i, (156 + warm) * light, 147 * light, (134 - warm) * light);
        s.height[i] = 1.4 - d;
      });
    }
    return 1.1;
  },

  bark(s) {
    const { size, random } = s;
    const wide = s.noise(4, 4);
    const lines = noise(size, random, 16, 4);
    s.each((i, x, y) => {
      const warp = Math.floor(x + (wide[i] - 0.5) * 60 + size) % size;
      const ridge = 1 - Math.abs(lines[(Math.floor(y / 7) % size) * size + warp] - 0.5) * 5;
      const crack = smooth(0.35, 0.95, ridge);
      const tone = 0.7 + wide[i] * 0.55 - crack * 0.42 + (random() - 0.5) * 0.12;
      const lichen = smooth(0.6, 0.72, wide[i]) * 14;
      s.set(i, 104 * tone, (92 + lichen) * tone, 78 * tone);
      s.height[i] = (1 - crack) * 5 + wide[i] * 2;
      s.rough[i] = 0.95;
    });
    return 1.3;
  },

  // Fonte : plaque d'égout à gauche, grille d'évacuation à droite.
  iron(s) {
    const { size, random } = s;
    const wide = s.noise(6, 5);
    const half = size / 2;
    s.each((i, x, y) => {
      let top;
      if (x < half) {
        // Un disque de la moitié gauche, étiré : la plaque occupe tout le carré UV 0–0,5 × 0–1.
        const px = (x / half) * 2 - 1;
        const py = (y / size) * 2 - 1;
        const r = Math.hypot(px, py);
        const checker = (Math.floor((px + 1) * 9) + Math.floor((py + 1) * 9)) % 2;
        const stud = Math.max(Math.abs((((px + 1) * 9) % 1) - 0.5), Math.abs((((py + 1) * 9) % 1) - 0.5)) < 0.36;
        top = r > 0.9 ? 1 : r > 0.85 ? 0 : r > 0.78 ? 1 : checker && stud ? 1 : 0.55;
      } else {
        const px = (x - half) / half;
        const bar = (px * 9) % 1;
        const rim = px < 0.05 || px > 0.95 || y < size * 0.07 || y > size * 0.93 || Math.abs(y / size - 0.5) < 0.04;
        top = rim || bar > 0.5 ? 1 : 0;
      }
      const rust = smooth(0.5, 0.72, wide[i]) * 0.6;
      const tone = (top < 0.1 ? 16 : 44 + top * 34) * (0.8 + wide[i] * 0.4) + (random() - 0.5) * 8;
      s.set(i, tone * (1 + rust * 0.45), tone * (1 + rust * 0.05), tone * (1 - rust * 0.3));
      s.height[i] = top * 5;
      s.rough[i] = 0.55 + rust * 0.4;
    });
    return 1;
  },
};

function dataTexture(data, size, colorSpace, anisotropy) {
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = colorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

/** Cartes d'une matière, prêtes pour un MeshStandardMaterial. Une répétition couvre 1 × 1 en UV. */
export function createSurfaceMaps(name, size, anisotropy) {
  const surface = new Surface(size, name.length * 97 + name.charCodeAt(0));
  const relief = PAINTERS[name](surface);
  const { color, height, rough } = surface;
  const map = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  surface.each((i, x, y) => {
    const o = i * 4;
    for (let c = 0; c < 3; c++) map[o + c] = clamp(color[i * 3 + c], 0, 255);
    const row = y * size;
    const dx = (height[row + ((x + 1) % size)] - height[row + ((x + size - 1) % size)]) * relief * 0.5;
    const dy = (height[((y + 1) % size) * size + x] - height[((y + size - 1) % size) * size + x]) * relief * 0.5;
    const length = Math.hypot(dx, dy, 1);
    normal[o] = 127.5 - (dx / length) * 127.5;
    normal[o + 1] = 127.5 - (dy / length) * 127.5;
    normal[o + 2] = 127.5 + 127.5 / length;
    roughness[o + 1] = clamp(rough[i]) * 255;
    map[o + 3] = normal[o + 3] = roughness[o + 3] = 255;
  });
  return {
    map: dataTexture(map, size, THREE.SRGBColorSpace, anisotropy),
    normalMap: dataTexture(normal, size, THREE.NoColorSpace, anisotropy),
    roughnessMap: dataTexture(roughness, size, THREE.NoColorSpace, anisotropy),
  };
}

/** Grandes nuances étalées sur plusieurs mètres : elles cachent la répétition des textures. */
export function createVariationMap() {
  const size = 256;
  const random = createRandom(41);
  const wide = noise(size, random, 5, 6);
  const other = noise(size, random, 9, 5);
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    data[i * 4] = smooth(0.2, 0.8, wide[i]) * 255;
    data[i * 4 + 1] = smooth(0.2, 0.8, other[i]) * 255;
    data[i * 4 + 3] = 255;
  }
  return dataTexture(data, size, THREE.NoColorSpace, 4);
}

function canvasOf(width, height, fill) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, height);
  }
  return ctx;
}

/**
 * Usure de toute la chaussée, sans répétition : rouge = peinture, vert = nuance, bleu = bitume des fissures.
 * `marks` : rectangles peints { x, z, width, depth } en mètres.
 */
export function createRoadWear(length, width, marks, anisotropy) {
  const scale = 64; // pixels par mètre
  const w = length * scale;
  const h = Math.round(width * scale);
  const random = createRandom(23);
  const px = (x) => (x + length / 2) * scale;
  const pz = (z) => (z + width / 2) * scale;

  const paint = canvasOf(w, h, '#000');
  paint.fillStyle = '#fff';
  for (const mark of marks) {
    paint.fillRect(px(mark.x - mark.width / 2), pz(mark.z - mark.depth / 2), mark.width * scale, mark.depth * scale);
  }

  const tone = canvasOf(w, h, 'rgb(128,128,128)');
  tone.filter = 'blur(10px)';
  // Bandes de roulement polies par les pneus, plus claires, et milieu de voie taché d'huile.
  for (const lane of [-1, 1]) {
    for (const wheel of [-0.75, 0.75]) {
      tone.fillStyle = 'rgba(165,165,165,.6)';
      tone.fillRect(0, pz(lane * 1.9 + wheel) - 13, w, 26);
    }
    tone.fillStyle = 'rgba(88,88,88,.45)';
    tone.fillRect(0, pz(lane * 1.9) - 12, w, 24);
    tone.fillStyle = 'rgba(70,70,70,.5)';
    tone.fillRect(0, pz((lane * width) / 2) - 10, w, 20);
  }
  tone.filter = 'none';
  // Reprises d'enrobé, plus sombres.
  const patches = [[-18.5, -2.6, 2.6, 1.3], [-5.5, 2.3, 3.4, 1.5], [11.5, -2.1, 2, 2.2], [20.5, 2.5, 3, 1.1]];
  const tar = canvasOf(w, h, '#000');
  tar.lineCap = tar.lineJoin = 'round';
  for (const [x, z, pw, ph] of patches) {
    tone.fillStyle = 'rgba(82,82,82,.8)';
    tone.fillRect(px(x - pw / 2), pz(z - ph / 2), pw * scale, ph * scale);
    tar.strokeStyle = 'rgba(255,255,255,.75)';
    tar.lineWidth = 2.5;
    tar.strokeRect(px(x - pw / 2), pz(z - ph / 2), pw * scale, ph * scale);
  }
  // Fissures, certaines rebouchées au bitume.
  for (let n = 0; n < 26; n++) {
    let x = random() * w;
    let y = random() * h;
    let angle = random() < 0.6 ? Math.PI / 2 + (random() - 0.5) : random() * Math.PI * 2;
    const sealed = n % 5 === 0;
    tar.strokeStyle = `rgba(255,255,255,${sealed ? 0.8 : 0.7})`;
    tar.beginPath();
    tar.moveTo(x, y);
    for (let k = 0; k < 14 + random() * 26; k++) {
      angle += (random() - 0.5) * 0.9;
      x += Math.cos(angle) * 6;
      y += Math.sin(angle) * 6;
      tar.lineTo(x, y);
    }
    tar.lineWidth = sealed ? 4.5 : 1.4;
    tar.stroke();
  }

  const image = paint.getImageData(0, 0, w, h);
  const toneData = tone.getImageData(0, 0, w, h).data;
  const tarData = tar.getImageData(0, 0, w, h).data;
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i + 1] = toneData[i];
    image.data[i + 2] = tarData[i];
  }
  paint.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(paint.canvas);
  texture.flipY = false;
  texture.anisotropy = anisotropy;
  return texture;
}

/** Image à fond transparent. Le fond prend la couleur `edge`, sinon le filtrage crée un liseré noir. */
function cutout(ctx, edge) {
  const { width, height } = ctx.canvas;
  const { data } = ctx.getImageData(0, 0, width, height);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) data.set([...edge, 0], i);
  }
  const texture = dataTexture(new Uint8Array(data.buffer), width, THREE.SRGBColorSpace, 4);
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.flipY = true;
  return texture;
}

export function createLeavesTexture() {
  const size = 512;
  const random = createRandom(5);
  const ctx = canvasOf(size, size);
  ctx.translate(size / 2, size / 2);
  ctx.strokeStyle = '#4b4034';
  for (let n = 0; n < 9; n++) {
    const angle = (n / 9) * Math.PI * 2 + random() * 0.5;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.cos(angle + 0.3) * 110, Math.sin(angle + 0.3) * 110, Math.cos(angle) * 215, Math.sin(angle) * 215);
    ctx.stroke();
  }
  for (let n = 0; n < 230; n++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * 222;
    const light = 0.62 + (n / 230) * 0.45 + random() * 0.15;
    const autumn = random() < 0.1 ? 1 : 0;
    const length = 15 + random() * 11;
    ctx.save();
    ctx.translate(Math.cos(angle) * distance, Math.sin(angle) * distance);
    ctx.rotate(angle + (random() - 0.5) * 2);
    ctx.fillStyle = `rgb(${(88 + autumn * 60) * light},${(108 + autumn * 6) * light},${(60 - autumn * 8) * light})`;
    ctx.beginPath();
    ctx.moveTo(-length, 0);
    ctx.quadraticCurveTo(0, -length * 0.75, length, 0);
    ctx.quadraticCurveTo(0, length * 0.75, -length, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,210,160,.3)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-length, 0);
    ctx.lineTo(length, 0);
    ctx.stroke();
    ctx.restore();
  }
  return cutout(ctx, [74, 90, 52]);
}

export function createTuftTexture() {
  const size = 256;
  const random = createRandom(17);
  const ctx = canvasOf(size, size);
  for (let n = 0; n < 75; n++) {
    const x = size * (0.2 + random() * 0.6);
    const lean = (x - size / 2) * 0.6 + (random() - 0.5) * 70;
    const top = size * (0.08 + random() * 0.6);
    const light = 0.6 + random() * 0.5;
    const straw = random() < 0.15 ? 45 : 0;
    ctx.fillStyle = `rgb(${(86 + straw) * light},${(106 + straw * 0.4) * light},${58 * light})`;
    ctx.beginPath();
    ctx.moveTo(x - 3.5, size);
    ctx.quadraticCurveTo(x - 1, size * 0.6, x + lean, top);
    ctx.quadraticCurveTo(x + 4, size * 0.6, x + 3.5, size);
    ctx.fill();
  }
  return cutout(ctx, [70, 86, 48]);
}

/** Ciel nuageux panoramique. `horizon` : couleur du brouillard, pour que le lointain s'y fonde. */
export function createSkyTexture(horizon) {
  const width = 1024;
  const height = 512;
  const ctx = canvasOf(width, height);
  const image = ctx.createImageData(width, height);
  const random = createRandom(88);
  const shape = noise(512, random, 3, 7);
  const light = noise(512, random, 6, 5);
  const base = [(horizon >> 16) & 255, (horizon >> 8) & 255, horizon & 255];
  const blue = [128, 148, 168];
  const sample = (map, x, z) => {
    const wrap = (value) => ((Math.floor(value) % 512) + 512) % 512;
    const fx = x - Math.floor(x);
    const fz = z - Math.floor(z);
    const [x0, x1, z0, z1] = [wrap(x), wrap(x + 1), wrap(z) * 512, wrap(z + 1) * 512];
    return (map[z0 + x0] * (1 - fx) + map[z0 + x1] * fx) * (1 - fz) + (map[z1 + x0] * (1 - fx) + map[z1 + x1] * fx) * fz;
  };
  for (let y = 0; y < height; y++) {
    const elevation = Math.PI / 2 - (y / height) * Math.PI;
    const up = Math.sin(elevation);
    // Les nuages sont sur un plafond plat : ils se resserrent vers l'horizon.
    const reach = (Math.cos(elevation) / (Math.max(up, 0) + 0.12)) * 95;
    const clear = smooth(0.03, 0.4, up);
    for (let x = 0; x < width; x++) {
      const angle = (x / width) * Math.PI * 2;
      const cx = Math.cos(angle) * reach;
      const cz = Math.sin(angle) * reach;
      const cover = smooth(0.36, 0.56, sample(shape, cx, cz));
      const shine = (sample(light, cx * 1.3 + 90, cz * 1.3) - 0.5) * 95 + 14;
      const o = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const cloud = 172 + shine + c * 2;
        const sky = blue[c] + (cloud - blue[c]) * (0.3 + 0.7 * cover);
        // Sous l'horizon : une teinte de sol, qui n'éclaire que les reflets.
        image.data[o + c] = up < -0.02 ? 92 - c * 3 : base[c] + (sky - base[c]) * clear;
      }
      image.data[o + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(ctx.canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
