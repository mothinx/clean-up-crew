import { createRandom } from './random.js';

// Dessin des taches. Chaque peintre remplit quatre calques de SIZE × SIZE :
//   color  : couleur et opacité (RGBA)
//   height : relief, de 0 (surface) à 1, qui devient une carte de normales
//   resist : 0 = part en premier au nettoyage, 1 = part en dernier
//   rough  : rugosité, de 0 (mouillé, brillant) à 1 (mat)
const SIZE = 512;
/** Côté du masque de nettoyage : plus petit que l'image, car il est renvoyé à la carte graphique à chaque coup d'outil. */
export const MASK_SIZE = 256;

const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (from, to, x) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const mixColor = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const css = ([r, g, b], alpha = 1) => `rgba(${r | 0},${g | 0},${b | 0},${alpha})`;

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
function getNoises() {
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
function sampler(noise, random) {
  const ox = Math.floor(random() * SIZE);
  const oy = Math.floor(random() * SIZE);
  return (x, y) => noise[((y + oy) & (SIZE - 1)) * SIZE + ((x + ox) & (SIZE - 1))];
}

function createContext() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.lineCap = ctx.lineJoin = 'round';
  return ctx;
}

const readPixels = (ctx) => ctx.getImageData(0, 0, SIZE, SIZE).data;

/** Appelle `pixel(i, x, y, nx, ny, border)` ; nx et ny vont de -1 à 1, border tombe à 0 au bord de l'image. */
function eachPixel(pixel) {
  for (let y = 0; y < SIZE; y++) {
    const ny = (y + 0.5) / SIZE * 2 - 1;
    for (let x = 0; x < SIZE; x++) {
      const nx = (x + 0.5) / SIZE * 2 - 1;
      pixel(y * SIZE + x, x, y, nx, ny, smooth(1, 0.86, Math.max(Math.abs(nx), Math.abs(ny))));
    }
  }
}

function setColor(layers, i, color, alpha) {
  layers.color[i * 4] = color[0];
  layers.color[i * 4 + 1] = color[1];
  layers.color[i * 4 + 2] = color[2];
  layers.color[i * 4 + 3] = alpha * 255;
}

function paintMoss(layers, random) {
  const { large, fine, cushions } = getNoises();
  const shape = sampler(large, random);
  const tint = sampler(large, random);
  const streak = sampler(large, random);
  const fuzz = sampler(fine, random);
  const cushion = sampler(cushions, random);
  eachPixel((i, x, y, nx, ny, border) => {
    const n = shape(x, y);
    const f = fuzz(x, y);
    const c = cushion(x, y);
    const body = 0.74 - Math.hypot(nx, ny * 0.95) + (n - 0.5) * 1.3;
    // La mousse forme des touffes, denses au cœur et éparses au bord.
    const density = smooth(-0.12, 0.5, body);
    const tuft = smooth(0.62, 0.8, density * 0.85 + c * 0.32 + (f - 0.5) * 0.35) * border;
    // Voile d'algues sombres, qui coule vers le bas du mur.
    const drip = smooth(0.45, 0.85, streak(x, y >> 4)) * clamp(ny + 0.35) * 0.95;
    const film = smooth(-0.2, 0.5, body + drip) * (0.45 + 0.4 * f) * 0.8 * border;
    const lit = clamp(c * 0.75 + (f - 0.5) * 0.9);
    const hue = smooth(0.35, 0.8, tint(x, y));
    const green = mixColor(mixColor([34, 44, 20], [52, 46, 24], hue), mixColor([104, 124, 48], [142, 136, 62], hue), lit);
    setColor(layers, i, mixColor([42, 46, 32], green, tuft), Math.max(film, tuft * 0.98));
    layers.height[i] = tuft * (0.35 + c * 0.45 + f * 0.3);
    layers.resist[i] = tuft * (0.35 + 0.65 * density) + (1 - tuft) * f * 0.3;
    layers.rough[i] = mix(0.75, 1, tuft);
  });
}

function paintMud(layers, random) {
  const { large, fine } = getNoises();
  const shape = sampler(large, random);
  const lumps = sampler(large, random);
  const grit = sampler(fine, random);

  // Éclaboussures projetées vers l'extérieur, dessinées à part puis fondues dans la flaque.
  const splash = createContext();
  splash.fillStyle = '#fff';
  for (let i = 0; i < 75; i++) {
    const angle = random() * Math.PI * 2;
    const distance = 0.45 + random() * 0.45;
    const radius = (2 + random() ** 3 * 17) * (1.25 - distance);
    splash.beginPath();
    splash.ellipse((1 + Math.cos(angle) * distance) * SIZE / 2, (1 + Math.sin(angle) * distance) * SIZE / 2,
      radius * (1 + random()), radius, angle, 0, Math.PI * 2);
    splash.fill();
  }
  const drops = readPixels(splash);

  // Deux empreintes de semelle, enfoncées dans la boue.
  const steps = createContext();
  const heading = random() * Math.PI * 2;
  for (const side of [-1, 1]) {
    steps.setTransform(1, 0, 0, 1, SIZE / 2, SIZE / 2);
    steps.rotate(heading);
    steps.translate(side * 27, side * 42);
    steps.fillStyle = 'rgba(255,255,255,.45)';
    steps.beginPath();
    steps.ellipse(0, -14, 13, 22, 0, 0, Math.PI * 2);
    steps.ellipse(0, 21, 10, 11, 0, 0, Math.PI * 2);
    steps.fill();
    steps.strokeStyle = '#fff';
    steps.lineWidth = 3;
    for (let bar = -30; bar <= 28; bar += 6.5) {
      if (bar > 4 && bar < 12) continue;
      const half = bar < 6 ? 9 : 6;
      steps.beginPath();
      steps.moveTo(-half, bar + 2);
      steps.lineTo(0, bar - 1);
      steps.lineTo(half, bar + 2);
      steps.stroke();
    }
  }
  const prints = readPixels(steps);

  eachPixel((i, x, y, nx, ny, border) => {
    const n = shape(x, y);
    const l = lumps(x, y);
    const f = grit(x, y);
    const body = 0.72 - Math.hypot(nx, ny) + (n - 0.5) * 1.1;
    const drop = drops[i * 4 + 3] / 255;
    const print = prints[i * 4 + 3] / 255;
    const film = smooth(-0.12, 0.08, body + (f - 0.5) * 0.12);
    const thick = Math.max(smooth(0.02, 0.3, body), drop * 0.7) * border;
    const relief = clamp(thick * (0.45 + (l - 0.5) * 1.1 + 0.15) + (f - 0.5) * 0.16 * thick - print * 0.5 * thick);
    // Les bosses sèchent et s'éclaircissent, les creux restent sombres et mouillés.
    const dry = smooth(0.3, 0.95, relief + (f - 0.5) * 0.35);
    const color = mixColor(mixColor([84, 68, 52], [48, 35, 24], thick), [88, 71, 54], dry * 0.8);
    const grain = 0.88 + f * 0.24;
    setColor(layers, i, color.map((c) => c * grain), Math.max(film * (0.4 + 0.25 * f), thick * 0.97) * border);
    layers.height[i] = relief;
    layers.resist[i] = clamp(thick * 0.6 + relief * 0.5);
    layers.rough[i] = mix(0.34, 0.9, Math.max(dry, 1 - thick));
  });
}

const LEAF_COLORS = [[158, 88, 34], [186, 130, 46], [104, 68, 38], [128, 116, 54], [140, 58, 30], [90, 74, 50]];

function leafPath(ctx, length, width, bend) {
  ctx.beginPath();
  ctx.moveTo(-length / 2, 0);
  ctx.bezierCurveTo(-length * 0.28, -width * 0.9 + bend, length * 0.15, -width * 0.65 + bend, length / 2, bend);
  ctx.bezierCurveTo(length * 0.15, width * 0.65 + bend, -length * 0.28, width * 0.9 + bend, -length / 2, 0);
}

function paintLeaves(layers, random) {
  const { large, fine } = getNoises();
  const shape = sampler(large, random);
  const grit = sampler(fine, random);
  const mottle = sampler(fine, random);
  const color = createContext();
  // Mêmes formes en niveaux : rouge = relief, vert = résistance au balai.
  const relief = createContext();
  const both = [color, relief];

  const place = (spread) => {
    const angle = random() * Math.PI * 2;
    const distance = random() ** 0.62 * spread;
    const x = (1 + Math.cos(angle) * distance) * SIZE / 2;
    const y = (1 + Math.sin(angle) * distance) * SIZE / 2;
    return [x, y, random() * Math.PI * 2];
  };
  const moveTo = ([x, y, angle]) => {
    for (const ctx of both) {
      ctx.setTransform(1, 0, 0, 1, x, y);
      ctx.rotate(angle);
    }
  };

  for (let i = 0; i < 9; i++) {
    moveTo(place(0.8));
    const length = 25 + random() * 45;
    const kink = (random() - 0.5) * 12;
    for (const ctx of both) {
      ctx.strokeStyle = ctx === color ? css([74, 56, 40]) : 'rgb(150,120,0)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-length / 2, 0);
      ctx.lineTo(0, kink);
      ctx.lineTo(length / 2, 0);
      ctx.moveTo(0, kink);
      ctx.lineTo(length * 0.2, kink + 9);
      ctx.stroke();
    }
  }

  for (let i = 0; i < 95; i++) {
    const spot = place(0.86);
    const length = 20 + random() * 20;
    const width = length * (0.36 + random() * 0.24);
    const bend = (random() - 0.5) * length * 0.25;
    const light = 0.75 + random() * 0.45;
    const base = LEAF_COLORS[Math.floor(random() * LEAF_COLORS.length)].map((c) => Math.min(255, c * light));

    // Ombre portée au sol, toujours du même côté.
    moveTo([spot[0] + 2.5, spot[1] + 3, spot[2]]);
    color.fillStyle = 'rgba(22,17,12,.4)';
    leafPath(color, length * 1.04, width * 1.04, bend);
    color.fill();

    moveTo(spot);
    const blade = color.createLinearGradient(0, -width * 0.6, 0, width * 0.6);
    blade.addColorStop(0, css(base.map((c) => c * 0.72)));
    blade.addColorStop(0.48, css(base));
    blade.addColorStop(0.52, css(base.map((c) => Math.min(255, c * 1.2))));
    blade.addColorStop(1, css(base.map((c) => c * 0.85)));
    color.fillStyle = blade;
    // Une feuille entière a la même résistance : elle part d'un coup, sans se dissoudre.
    const resist = Math.floor(70 + random() * 185);
    const curl = relief.createLinearGradient(0, -width * 0.6, 0, width * 0.6);
    curl.addColorStop(0, `rgb(255,${resist},0)`);
    curl.addColorStop(0.5, `rgb(120,${resist},0)`);
    curl.addColorStop(1, `rgb(235,${resist},0)`);
    relief.fillStyle = curl;
    for (const ctx of both) {
      leafPath(ctx, length, width, bend);
      ctx.fill();
    }

    color.strokeStyle = css(base.map((c) => c * 0.5), 0.8);
    color.lineWidth = 1.1;
    color.beginPath();
    color.moveTo(-length * 0.68, -bend * 0.4);
    color.quadraticCurveTo(0, bend * 0.25, length * 0.45, bend);
    color.stroke();
    color.lineWidth = 0.6;
    color.beginPath();
    for (let vein = -0.28; vein < 0.3; vein += 0.14) {
      for (const side of [-1, 1]) {
        color.moveTo(vein * length, bend * 0.3);
        color.lineTo((vein + 0.13) * length, bend * 0.5 + side * width * 0.34);
      }
    }
    color.stroke();
  }

  const leaves = readPixels(color);
  const levels = readPixels(relief);
  eachPixel((i, x, y, nx, ny, border) => {
    const f = grit(x, y);
    const body = 0.72 - Math.hypot(nx, ny) + (shape(x, y) - 0.5) * 1.1;
    const dust = clamp(smooth(-0.15, 0.45, body) * (0.3 + 0.6 * f)) * 0.8 * border;
    const leaf = leaves[i * 4 + 3] / 255;
    const solid = levels[i * 4 + 3] / 255;
    const speck = 0.82 + 0.36 * mottle(x, y);
    const sand = mixColor([112, 92, 66], [172, 150, 114], f);
    const alpha = leaf + dust * (1 - leaf);
    const own = alpha > 0 ? leaf / alpha : 0;
    const j = i * 4;
    setColor(layers, i, mixColor(sand, [leaves[j] * speck, leaves[j + 1] * speck, leaves[j + 2] * speck], own), alpha);
    layers.height[i] = mix(dust * f * 0.35, 0.35 + levels[j] / 255 * 0.5, solid);
    layers.resist[i] = mix(f * 0.5, levels[j + 1] / 255, solid);
    layers.rough[i] = mix(1, 0.72, solid);
  });
}

// Lettres tracées à la bombe : des traits, dans une case de 1 × 1. Aucune police n'est nécessaire,
// le graffiti est donc le même sur tous les ordinateurs.
const curve = (cx, cy, rx, ry, from, to) => Array.from({ length: 13 }, (_, i) => {
  const angle = (from + ((to - from) * i) / 12) * Math.PI / 180;
  return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
});
const LETTERS = {
  A: [[[0.02, 1], [0.5, 0], [0.98, 1]], [[0.22, 0.66], [0.8, 0.66]]],
  B: [[[0.08, 1], [0.08, 0], [0.5, 0], ...curve(0.5, 0.24, 0.36, 0.24, -90, 90), [0.1, 0.48]],
    [[0.5, 0.48], ...curve(0.52, 0.74, 0.42, 0.26, -90, 90), [0.08, 1]]],
  C: [curve(0.55, 0.5, 0.5, 0.5, -48, -312)],
  E: [[[0.95, 0], [0.08, 0], [0.08, 1], [0.98, 1]], [[0.08, 0.48], [0.8, 0.48]]],
  H: [[[0.06, 0], [0.06, 1]], [[0.94, 0], [0.94, 1]], [[0.06, 0.5], [0.94, 0.5]]],
  K: [[[0.08, 0], [0.08, 1]], [[0.92, 0], [0.12, 0.54], [0.98, 1]]],
  L: [[[0.1, 0], [0.1, 1], [0.95, 1]]],
  N: [[[0.05, 1], [0.05, 0], [0.95, 1], [0.95, 0]]],
  O: [curve(0.5, 0.5, 0.5, 0.5, -90, 270)],
  P: [[[0.08, 1], [0.08, 0], [0.5, 0], ...curve(0.5, 0.28, 0.42, 0.28, -90, 90), [0.1, 0.56]]],
  R: [[[0.08, 1], [0.08, 0], [0.5, 0], ...curve(0.5, 0.26, 0.4, 0.26, -90, 90), [0.1, 0.52]], [[0.42, 0.52], [0.98, 1]]],
  S: [[...curve(0.5, 0.25, 0.42, 0.25, -30, -270), ...curve(0.5, 0.75, 0.44, 0.25, -90, 150)]],
  U: [[[0.06, 0], [0.06, 0.58], ...curve(0.5, 0.58, 0.44, 0.42, 180, 0), [0.94, 0]]],
  Z: [[[0.05, 0], [0.95, 0], [0.05, 1], [0.97, 1]]],
};

function paintGraffiti(layers, random, { text, paint }) {
  const { large, fine } = getNoises();
  const wear = sampler(large, random);
  const pores = sampler(fine, random);
  const ink = [26, 23, 32];
  const ctx = createContext();
  const relief = createContext();

  const pitch = 408 / text.length;
  const width = pitch * 0.68;
  const strokes = [...text].flatMap((letter, index) => {
    const height = 150 + random() * 26;
    const left = 52 + index * pitch + (pitch - width) / 2;
    const top = SIZE / 2 - height / 2 + (index % 2 ? 9 : -9) - (index - text.length / 2) * 7;
    const lean = -10 - random() * 14;
    return LETTERS[letter].map((points) => points.map(([x, y]) => [left + x * width + (0.5 - y) * -lean, top + y * height]));
  });
  const trace = (target, dx = 0, dy = 0) => {
    target.beginPath();
    for (const points of strokes) points.forEach(([x, y], i) => (i ? target.lineTo(x + dx, y + dy) : target.moveTo(x + dx, y + dy)));
    target.stroke();
  };
  const spray = (color, count, spread, size, alpha) => {
    ctx.fillStyle = css(color, alpha);
    for (let i = 0; i < count; i++) {
      const points = strokes[Math.floor(random() * strokes.length)];
      const k = Math.floor(random() * (points.length - 1));
      const t = random();
      const angle = random() * Math.PI * 2;
      const distance = (random() + random() + random()) / 3 * spread;
      ctx.beginPath();
      ctx.arc(mix(points[k][0], points[k + 1][0], t) + Math.cos(angle) * distance,
        mix(points[k][1], points[k + 1][1], t) + Math.sin(angle) * distance, size * (0.4 + random()), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // Brouillard de peinture autour du tracé, puis l'ombre, le contour et le remplissage.
  spray(paint, 260, 62, 17, 0.035);
  spray(paint, 900, 78, 1.1, 0.4);
  const thickness = Math.min(27, pitch * 0.29);
  ctx.strokeStyle = css(ink);
  ctx.lineWidth = thickness + 15;
  trace(ctx, 7, 8);
  trace(ctx);
  spray(ink, 500, 36, 1, 0.5);
  const fill = ctx.createLinearGradient(0, 160, 0, 350);
  fill.addColorStop(0, css(paint.map((c) => Math.min(255, c * 1.12 + 46))));
  fill.addColorStop(0.55, css(paint));
  fill.addColorStop(1, css(paint.map((c) => c * 0.62)));
  ctx.strokeStyle = fill;
  ctx.lineWidth = thickness;
  trace(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([24, 60, 7, 90]);
  trace(ctx, -thickness * 0.2, -thickness * 0.22);
  ctx.setLineDash([]);

  // Coulures : un filet fin qui finit par une goutte.
  relief.strokeStyle = 'rgba(255,255,255,.45)';
  relief.lineWidth = thickness + 13;
  trace(relief);
  for (let i = 0; i < 9; i++) {
    const points = strokes[Math.floor(random() * strokes.length)];
    const [x, y] = points.reduce((low, point) => (point[1] > low[1] ? point : low));
    const start = x + (random() - 0.5) * thickness;
    const end = Math.min(478, y + thickness / 2 + 14 + random() ** 1.6 * 105);
    const radius = 1.3 + random() * 1.3;
    const color = random() < 0.6 ? css(ink) : css(paint.map((c) => c * 0.7));
    for (const target of [ctx, relief]) {
      target.strokeStyle = target.fillStyle = target === ctx ? color : '#fff';
      target.lineWidth = radius * 1.5;
      target.beginPath();
      target.moveTo(start, y);
      target.lineTo(start, end);
      target.stroke();
      target.beginPath();
      target.ellipse(start, end, radius * 1.3, radius * 2.2, 0, 0, Math.PI * 2);
      target.fill();
    }
  }

  const pixels = readPixels(ctx);
  const levels = readPixels(relief);
  eachPixel((i, x, y, _nx, _ny, border) => {
    const j = i * 4;
    const f = pores(x, y);
    const w = wear(x, y);
    // La peinture ne remplit pas les pores du mur, et s'use par endroits.
    const hold = 1 - 0.7 * smooth(0.7, 1, f * 0.72 + w * 0.42);
    const tone = 0.86 + 0.16 * w + 0.1 * f;
    setColor(layers, i, [pixels[j] * tone, pixels[j + 1] * tone, pixels[j + 2] * tone], pixels[j + 3] / 255 * hold * border);
    layers.height[i] = levels[j + 3] / 255 * 0.3 * hold;
    layers.resist[i] = clamp(1.25 - f * 0.75 - w * 0.5);
    layers.rough[i] = 0.55 + 0.35 * f;
  });
}

// `bump` : force du relief.
const PAINTERS = {
  moss: { paint: paintMoss, bump: 5 },
  graffiti: { paint: paintGraffiti, bump: 2 },
  dust: { paint: paintLeaves, bump: 3.5 },
  mud: { paint: paintMud, bump: 9 },
};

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
  const { paint, bump } = PAINTERS[type];
  paint(layers, createRandom(seed), tag);
  return {
    size: SIZE,
    color: new Uint8Array(layers.color.buffer),
    detail: packDetail(layers, bump),
    mask: createMask(layers.color),
  };
}
