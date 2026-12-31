import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from './random.js';

// Détritus et zones de déchets partagent une seule image de 4 × 4 cases, donc un seul matériau :
// tout s'affiche en quelques draw calls.
const GRID = 4;
const CELL = 512;

const random = createRandom(23);
const between = (min, max) => min + random() * (max - min);

function fill(ctx, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, CELL, CELL);
}

function speckle(ctx, count, color, min, max) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const size = between(min, max);
    ctx.fillRect(random() * CELL, random() * CELL, size, size);
  }
}

function smudges(ctx, count, color, radius) {
  for (let i = 0; i < count; i++) {
    const x = random() * CELL;
    const y = random() * CELL;
    const r = radius * between(0.4, 1.2);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, `rgba(${color},.35)`);
    gradient.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// Plis d'une feuille froissée : une ligne claire contre une ligne sombre.
function creases(ctx, count, alpha) {
  ctx.lineWidth = 2;
  for (let i = 0; i < count; i++) {
    const x = random() * CELL;
    const y = random() * CELL;
    const dx = between(-120, 120);
    const dy = between(-120, 120);
    for (const [offset, tone] of [[0, 0], [2, 255]]) {
      ctx.strokeStyle = `rgba(${tone},${tone},${tone},${alpha})`;
      ctx.beginPath();
      ctx.moveTo(x + offset, y + offset);
      ctx.lineTo(x + dx + offset, y + dy + offset);
      ctx.stroke();
    }
  }
}

function text(ctx, value, x, y, size, color, { weight = 900, angle = 0, width } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.font = `${weight} ${size}px "Arial Black", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, 0, 0, width);
  ctx.restore();
}

function disc(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

// Chaque case : rugosité, métal, dessin. Les étiquettes s'enroulent autour des objets.
const CELLS = {
  can: [0.35, 0.35, (ctx) => {
    fill(ctx, '#c3202b');
    ctx.fillStyle = '#c9cdd0';
    ctx.fillRect(0, 0, CELL, 56);
    ctx.fillRect(0, CELL - 50, CELL, 50);
    ctx.fillStyle = '#f3ede2';
    ctx.beginPath();
    ctx.moveTo(0, 330);
    ctx.bezierCurveTo(150, 250, 330, 440, CELL, 330);
    ctx.lineTo(CELL, 375);
    ctx.bezierCurveTo(330, 480, 150, 300, 0, 375);
    ctx.fill();
    for (const x of [128, 384]) text(ctx, 'ZESTO', x, 200, 78, '#fff', { angle: -0.12, width: 220 });
    smudges(ctx, 10, '40,30,20', 60);
  }],
  metal: [0.35, 0.35, (ctx) => {
    fill(ctx, '#c4c8cb');
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(${random() < 0.5 ? '255,255,255' : '70,75,80'},.12)`;
      ctx.fillRect(0, random() * CELL, CELL, between(1, 4));
    }
  }],
  bottle: [0.18, 0, (ctx) => {
    fill(ctx, '#b9d3dc');
    // Reflets verticaux et eau restante : évite un matériau transparent en plus.
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(${random() < 0.6 ? '255,255,255' : '96,138,155'},${between(0.12, 0.4)})`;
      ctx.fillRect(random() * CELL, 0, between(4, 26), CELL);
    }
    ctx.fillStyle = '#1f6fb2';
    ctx.fillRect(0, 210, CELL, 130);
    ctx.fillStyle = '#e9f3f8';
    ctx.fillRect(0, 222, CELL, 8);
    ctx.fillRect(0, 320, CELL, 8);
    for (const x of [128, 384]) text(ctx, 'Claireau', x, 275, 54, '#fff', { width: 220 });
  }],
  glass: [0.12, 0, (ctx) => {
    fill(ctx, '#2f5634');
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = `rgba(${random() < 0.5 ? '150,200,140' : '10,28,14'},${between(0.1, 0.35)})`;
      ctx.fillRect(random() * CELL, 0, between(6, 30), CELL);
    }
    ctx.fillStyle = '#e6dcc0';
    ctx.fillRect(40, 290, 330, 150);
    ctx.strokeStyle = '#8b2f2a';
    ctx.lineWidth = 6;
    ctx.strokeRect(54, 304, 302, 122);
    text(ctx, 'LIMONADE', 205, 350, 46, '#5a231f', { width: 270 });
    text(ctx, 'artisanale', 205, 396, 28, '#5a231f', { weight: 400 });
  }],
  cup: [0.75, 0, (ctx) => {
    fill(ctx, '#efe9dd');
    ctx.fillStyle = '#7a4a2b';
    ctx.fillRect(0, 170, CELL, 200);
    for (let x = 0; x < CELL; x += 12) {
      ctx.fillStyle = 'rgba(30,14,4,.25)';
      ctx.fillRect(x, 170, 5, 200);
    }
    for (const x of [128, 384]) {
      disc(ctx, x, 270, 66, '#efe9dd');
      text(ctx, 'CAFÉ', x, 272, 40, '#7a4a2b', { width: 110 });
    }
    smudges(ctx, 8, '80,45,15', 70);
  }],
  plastic: [0.5, 0, (ctx) => {
    fill(ctx, '#f1f1ee');
    smudges(ctx, 8, '110,100,85', 90);
  }],
  pizza: [0.9, 0, (ctx) => {
    fill(ctx, '#d9c6a2');
    ctx.strokeStyle = '#b3261e';
    ctx.lineWidth = 14;
    ctx.strokeRect(28, 28, CELL - 56, CELL - 56);
    disc(ctx, 256, 285, 128, '#c98a3f');
    disc(ctx, 256, 285, 110, '#e3b04b');
    for (let i = 0; i < 9; i++) disc(ctx, 256 + Math.cos(i * 2.4) * (22 + i * 7), 285 + Math.sin(i * 2.4) * (22 + i * 7), 16, '#b3261e');
    text(ctx, 'PIZZA', 256, 100, 90, '#b3261e');
    text(ctx, 'bien chaude', 256, 452, 36, '#b3261e', { weight: 700 });
    smudges(ctx, 9, '95,55,15', 80);
  }],
  cardboard: [0.95, 0, (ctx) => {
    fill(ctx, '#b8976a');
    for (let y = 0; y < CELL; y += 10) {
      ctx.fillStyle = 'rgba(80,50,20,.1)';
      ctx.fillRect(0, y, CELL, 4);
    }
    speckle(ctx, 900, 'rgba(70,45,20,.25)', 1, 4);
    smudges(ctx, 8, '70,42,14', 110);
  }],
  paper: [0.95, 0, (ctx) => {
    fill(ctx, '#e4e1d8');
    text(ctx, 'LE QUARTIER', 256, 52, 58, '#33322f', { width: 470 });
    ctx.fillStyle = 'rgba(50,50,48,.6)';
    for (let column = 0; column < 4; column++) {
      for (let y = 105; y < CELL - 14; y += 11) {
        if (column === 1 && y < 270) continue;
        ctx.fillRect(16 + column * 124, y, between(70, 108), 4);
      }
    }
    ctx.fillStyle = '#8d8b85';
    ctx.fillRect(140, 105, 108, 150);
    creases(ctx, 60, 0.18);
  }],
  chips: [0.3, 0.2, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, CELL);
    gradient.addColorStop(0, '#f0b021');
    gradient.addColorStop(1, '#d9641c');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CELL, CELL);
    disc(ctx, 256, 240, 130, '#a8231c');
    text(ctx, 'CROC', 256, 222, 88, '#fff', { angle: -0.1, width: 230 });
    text(ctx, 'chips salées', 256, 290, 34, '#ffe08a', { weight: 700, angle: -0.1 });
    for (const [x, y] of [[130, 420], [250, 440], [380, 415]]) disc(ctx, x, y, 38, '#f4cf6a');
    ctx.fillStyle = '#c9ccce';
    ctx.fillRect(0, 0, CELL, 26);
    ctx.fillRect(0, CELL - 26, CELL, 26);
    creases(ctx, 50, 0.16);
  }],
  bag: [0.32, 0, (ctx) => {
    fill(ctx, '#26282b');
    for (let i = 0; i < 90; i++) {
      const x = random() * CELL;
      ctx.strokeStyle = `rgba(${random() < 0.5 ? '140,148,156' : '0,0,0'},${between(0.08, 0.28)})`;
      ctx.lineWidth = between(1, 7);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + between(-60, 60), 170, x + between(-60, 60), 340, x + between(-90, 90), CELL);
      ctx.stroke();
    }
  }],
  bin: [0.6, 0, (ctx) => {
    // Plastique moulé, gris clair : la couleur vient des sommets.
    fill(ctx, '#d4d4d4');
    speckle(ctx, 9000, 'rgba(0,0,0,.06)', 1, 3);
    speckle(ctx, 9000, 'rgba(255,255,255,.08)', 1, 3);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(255,255,255,${between(0.05, 0.2)})`;
      ctx.fillRect(random() * CELL, random() * CELL, between(20, 110), 1.5);
    }
    const dirt = ctx.createLinearGradient(0, CELL * 0.55, 0, CELL);
    dirt.addColorStop(0, 'rgba(70,58,40,0)');
    dirt.addColorStop(1, 'rgba(70,58,40,.5)');
    ctx.fillStyle = dirt;
    ctx.fillRect(0, 0, CELL, CELL);
    smudges(ctx, 5, '60,50,38', 60);
  }],
  sign: [0.45, 0, (ctx) => {
    // Panneau deux fois plus large que haut : les dessins sont pré-étirés en hauteur.
    fill(ctx, '#17693f');
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 12;
    ctx.strokeRect(18, 30, CELL - 36, CELL - 60);
    ctx.save();
    ctx.scale(1, 2);
    ctx.fillStyle = '#fff';
    ctx.fillRect(48, 76, 78, 11);
    ctx.fillRect(74, 64, 26, 10);
    ctx.beginPath();
    ctx.moveTo(54, 94);
    ctx.lineTo(120, 94);
    ctx.lineTo(112, 190);
    ctx.lineTo(62, 190);
    ctx.fill();
    ctx.fillStyle = '#17693f';
    for (const x of [71, 84, 97]) ctx.fillRect(x, 106, 6, 70);
    text(ctx, 'ZONE DE', 308, 100, 50, '#fff', { width: 330 });
    text(ctx, 'DÉCHETS', 308, 160, 62, '#fff', { width: 330 });
    ctx.restore();
    smudges(ctx, 5, '30,25,15', 70);
  }],
  slab: [0.95, 0, (ctx) => {
    fill(ctx, '#8f9190');
    smudges(ctx, 22, '50,48,44', 120);
    speckle(ctx, 9000, 'rgba(40,40,40,.22)', 1, 3);
    speckle(ctx, 9000, 'rgba(225,225,220,.2)', 1, 3);
    ctx.strokeStyle = 'rgba(222,178,40,.85)';
    ctx.lineWidth = 16;
    ctx.strokeRect(18, 26, CELL - 36, CELL - 52);
    // Peinture usée
    speckle(ctx, 1500, 'rgba(143,145,144,.8)', 1, 6);
  }],
  wood: [0.9, 0, (ctx) => {
    fill(ctx, '#8d7457');
    for (let i = 0; i < 230; i++) {
      ctx.fillStyle = `rgba(${random() < 0.7 ? '48,32,18' : '205,180,145'},${between(0.05, 0.2)})`;
      ctx.fillRect(random() * CELL, 0, between(1, 5), CELL);
    }
    for (let i = 0; i < 4; i++) disc(ctx, random() * CELL, random() * CELL, between(6, 13), 'rgba(50,32,18,.6)');
    smudges(ctx, 8, '55,60,45', 110);
  }],
  crust: [0.9, 0, (ctx) => {
    fill(ctx, '#d99f4e');
    smudges(ctx, 24, '120,62,18', 60);
    speckle(ctx, 500, 'rgba(110,55,20,.4)', 2, 7);
  }],
};
const CELL_NAMES = Object.keys(CELLS);

/** Matériau commun. `rough` et `metal` viennent d'une petite seconde image, une couleur par case. */
export function createLitterMaterial(anisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GRID * CELL;
  const ctx = canvas.getContext('2d');
  const surface = new Uint8Array(GRID * GRID * 4);
  CELL_NAMES.forEach((name, index) => {
    const [rough, metal, paint] = CELLS[name];
    const column = index % GRID;
    const row = Math.floor(index / GRID);
    ctx.save();
    ctx.beginPath();
    ctx.rect(column * CELL, row * CELL, CELL, CELL);
    ctx.clip();
    ctx.translate(column * CELL, row * CELL);
    paint(ctx);
    ctx.restore();
    // Les DataTexture commencent en bas, le canvas en haut.
    surface.set([0, rough * 255, metal * 255, 255], ((GRID - 1 - row) * GRID + column) * 4);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  const surfaceMap = new THREE.DataTexture(surface, GRID, GRID);
  surfaceMap.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    map, roughnessMap: surfaceMap, metalnessMap: surfaceMap, roughness: 1, metalness: 1, vertexColors: true, side: THREE.DoubleSide,
  });
}

/** Tache d'ombre douce posée sous chaque détritus. */
export function createContactShadowMaterial() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.hypot(x - 31.5, y - 31.5) / 31.5;
      data[(y * size + x) * 4 + 3] = 150 * Math.max(0, 1 - distance) ** 1.3;
    }
  }
  const map = new THREE.DataTexture(data, size, size);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
}

/** Place les UV (0 à 1) d'une pièce dans une case de l'image et lui donne une couleur. */
function skin(geometry, cell, color = 0xffffff) {
  const result = geometry.index ? geometry.toNonIndexed() : geometry;
  const index = CELL_NAMES.indexOf(cell);
  const column = index % GRID;
  const row = Math.floor(index / GRID);
  const { uv, position } = result.attributes;
  // Petite marge, pour que les cases voisines ne débordent pas de loin.
  const inset = (value) => 0.015 + Math.min(1, Math.max(0, value)) * 0.97;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (column + inset(uv.getX(i))) / GRID, 1 - (row + 1 - inset(uv.getY(i))) / GRID);
  }
  const tint = new THREE.Color(color);
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
  result.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return result;
}

/** Objet de révolution. `profile` : liste de [rayon, hauteur], de bas en haut. */
function lathe(profile, segments = 18) {
  const geometry = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  const { uv, position } = geometry.attributes;
  const top = profile.at(-1)[1];
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / top);
  return geometry;
}

/** Froisse la surface. Ne dépend que de la position : les bords cousus restent joints. */
function crumple(geometry, amount, frequency, { flat = false } = {}) {
  const { position } = geometry.attributes;
  const p = new THREE.Vector3();
  const wave = (a, b, c) => Math.sin(a * frequency + 1.3) * Math.sin(b * frequency * 1.31 + 0.7) + 0.5 * Math.sin(c * frequency * 2.3 + a * frequency);
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    position.setXYZ(i, p.x + wave(p.y, p.z, p.x) * amount, p.y + wave(p.z, p.x, p.y) * amount, p.z + wave(p.x, p.y, p.z) * amount);
  }
  const result = flat && geometry.index ? geometry.toNonIndexed() : geometry;
  result.computeVertexNormals();
  return result;
}

/** Couche l'objet si besoin, puis le pose sur le sol, centré. */
function settle(parts, rotation = [0, 0, 0]) {
  const geometry = mergeGeometries(parts);
  geometry.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)));
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  return geometry.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2);
}

const LYING = [0, 0, Math.PI / 2];

// Tailles un peu plus grandes que nature, pour rester visibles à hauteur d'œil.
export const LITTER_MODELS = {
  can() {
    const body = lathe([[0, 0.004], [0.034, 0], [0.047, 0.014], [0.047, 0.04], [0.047, 0.07], [0.047, 0.1], [0.047, 0.13], [0.047, 0.155], [0.036, 0.172]], 20);
    const top = lathe([[0, 0.166], [0.03, 0.166], [0.036, 0.173]], 20);
    return settle([skin(crumple(body, 0.005, 38), 'can'), skin(crumple(top, 0.005, 38), 'metal')], LYING);
  },
  bottle() {
    const profile = [[0, 0.006], [0.04, 0], [0.052, 0.018]];
    for (let i = 0; i < 9; i++) profile.push([i % 2 ? 0.047 : 0.052, 0.04 + i * 0.022]);
    profile.push([0.05, 0.25], [0.036, 0.29], [0.018, 0.315], [0.018, 0.33]);
    const cap = lathe([[0.022, 0.322], [0.022, 0.35], [0, 0.352]], 14);
    return settle([skin(crumple(lathe(profile), 0.004, 24), 'bottle'), skin(cap, 'plastic', 0x2a78c4)], LYING);
  },
  glass() {
    const body = lathe([[0, 0.01], [0.042, 0], [0.046, 0.012], [0.046, 0.19], [0.038, 0.225], [0.019, 0.265], [0.017, 0.33], [0.021, 0.332], [0.021, 0.348], [0.014, 0.35]], 22);
    return settle([skin(body, 'glass')], LYING);
  },
  cup() {
    const body = lathe([[0, 0.006], [0.036, 0], [0.04, 0.05], [0.0445, 0.1], [0.049, 0.15]], 20);
    const lid = lathe([[0.053, 0.146], [0.053, 0.156], [0.046, 0.158], [0.044, 0.172], [0.036, 0.172], [0.034, 0.166], [0, 0.166]], 20);
    return settle([skin(body, 'cup'), skin(lid, 'plastic', 0x4a3a30)], [0, 0, Math.PI / 2 - 0.05]);
  },
  pizza() {
    const size = 0.42;
    const tray = new THREE.BoxGeometry(size, 0.035, size).translate(0, 0.0175, 0);
    // Couvercle entrouvert, articulé à l'arrière.
    const lid = new THREE.BoxGeometry(size, 0.008, size).translate(0, 0, size / 2).rotateX(-0.42).translate(0, 0.04, -size / 2);
    const slice = new THREE.CylinderGeometry(0.17, 0.17, 0.016, 10, 1, false, 0, 0.8).translate(0, 0.043, 0.02);
    const crust = new THREE.TorusGeometry(0.165, 0.014, 6, 10, 0.8).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(0, 0.046, 0.02);
    return settle([skin(tray, 'cardboard'), skin(lid, 'pizza'), skin(slice, 'crust', 0xffc890), skin(crust, 'crust')]);
  },
  paper() {
    return settle([skin(crumple(new THREE.IcosahedronGeometry(0.075, 3), 0.014, 42, { flat: true }), 'paper')]);
  },
  chips() {
    // Deux feuilles gonflées, soudées sur les bords.
    const sheet = (sign) => {
      const geometry = new THREE.PlaneGeometry(0.22, 0.3, 12, 16);
      const { position } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i) / 0.11;
        const y = position.getY(i) / 0.15;
        position.setZ(i, sign * 0.036 * Math.sqrt(Math.max(0, (1 - x ** 4) * (1 - y ** 4))));
      }
      return skin(crumple(geometry, 0.007, 40, { flat: true }), 'chips');
    };
    return settle([sheet(1), sheet(-1)], [-Math.PI / 2, 0, 0]);
  },
  bag() {
    const geometry = lathe([[0, 0], [0.16, 0.004], [0.235, 0.05], [0.262, 0.13], [0.25, 0.22], [0.2, 0.31], [0.12, 0.38], [0.045, 0.415], [0.032, 0.435], [0.06, 0.47], [0.075, 0.5]], 40);
    const { position } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      const angle = Math.atan2(z, x);
      // Les plis se resserrent vers le nœud.
      const fold = 1 + (0.03 + 0.16 * (y / 0.5) ** 2) * Math.sin(angle * 9 + y * 6) + 0.05 * Math.sin(angle * 3 + 1);
      position.setXYZ(i, x * fold, y, z * fold);
    }
    return settle([skin(crumple(geometry, 0.009, 17), 'bag')]);
  },
};

const place = (geometry, x, y, z) => geometry.translate(x, y, z);

export const ZONE_SIZE = { width: 3.5, depth: 1.8 };
export const BIN_OFFSETS = [-0.95, 0, 0.95];
export const HINGE = { y: 1.06, z: 0.24 };
const GREEN = 0x4f8a62;
const BLACK = 0x26282a;

function binBody(x) {
  const body = new THREE.BoxGeometry(0.6, 0.94, 0.66);
  const { position } = body.attributes;
  for (let i = 0; i < position.count; i++) {
    // Plus étroite en bas, comme un vrai bac roulant.
    if (position.getY(i) < 0) position.setXYZ(i, position.getX(i) * 0.8, position.getY(i), position.getZ(i) * 0.76 - 0.03);
  }
  body.computeVertexNormals();
  const at = (geometry, px, py, pz) => place(geometry, x + px, py, pz);
  const parts = [
    skin(at(body, 0, 0.55, 0.58), 'bin', GREEN),
    skin(at(new THREE.BoxGeometry(0.55, 0.012, 0.6), 0, 1.022, 0.58), 'bin', 0x0d0f0e),
    skin(at(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8).rotateZ(Math.PI / 2), 0, 1.0, 0.17), 'bin', GREEN),
    skin(at(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 8).rotateZ(Math.PI / 2), 0, 0.16, 0.3), 'metal'),
  ];
  // Rebord moulé et nervures
  for (const [w, d, px, pz] of [[0.68, 0.05, 0, 0.23], [0.68, 0.05, 0, 0.93], [0.05, 0.7, -0.315, 0.58], [0.05, 0.7, 0.315, 0.58]]) {
    parts.push(skin(at(new THREE.BoxGeometry(w, 0.07, d), px, 1.0, pz), 'bin', GREEN));
  }
  for (const px of [-0.17, 0.17]) {
    parts.push(skin(at(new THREE.BoxGeometry(0.03, 0.72, 0.03).rotateX(0.09), px, 0.56, 0.862), 'bin', GREEN));
  }
  for (const px of [-0.28, 0.28]) {
    parts.push(skin(at(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 18).rotateZ(Math.PI / 2), px, 0.16, 0.3), 'bin', BLACK));
    parts.push(skin(at(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 12).rotateZ(Math.PI / 2), px, 0.16, 0.3), 'metal'));
  }
  return parts;
}

/** Couvercle bombé, articulé à l'origine et tendu vers +Z. */
export function createLid() {
  const shell = new THREE.BoxGeometry(0.7, 0.05, 0.76, 6, 1, 6);
  const { position } = shell.attributes;
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < 0) continue;
    const x = position.getX(i) / 0.35;
    const z = position.getZ(i) / 0.38;
    position.setY(i, position.getY(i) + 0.07 * (1 - x ** 4) * (1 - z ** 4));
  }
  shell.computeVertexNormals();
  return mergeGeometries([
    skin(place(shell, 0, 0, 0.36), 'bin', GREEN),
    skin(place(new THREE.BoxGeometry(0.24, 0.035, 0.07), 0, -0.005, 0.76), 'bin', GREEN),
  ]);
}

/** Forme simplifiée d'une zone, pour le jet d'eau : viser chaque planche coûterait trop cher par frame. */
export function createZoneHitbox() {
  const { width, depth } = ZONE_SIZE;
  const half = width / 2 - 0.1;
  const box = (w, h, d, x, y, z) => place(new THREE.BoxGeometry(w, h, d), x, y, z);
  return mergeGeometries([
    box(width, 0.1, depth, 0, 0.03, depth / 2),
    box(half * 2, 1.34, 0.05, 0, 0.79, 0.075),
    ...[-1, 1].map((side) => box(0.03, 1.34, 1.05, side * half, 0.79, 0.6)),
    box(1.24, 0.66, 0.04, 0, 2.12, 0.075),
    ...BIN_OFFSETS.map((x) => box(0.62, 1.1, 0.7, x, 0.55, 0.58)),
  ]);
}

/** Zone de déchets : dalle, claustra, panneau et trois bacs. Le dos est en z = 0, l'ouverture vers +Z. */
export function createZone() {
  const { width, depth } = ZONE_SIZE;
  const parts = [skin(place(new THREE.BoxGeometry(width, 0.1, depth), 0, 0.03, depth / 2), 'slab')];
  const board = (w, h, d, x, y, z) => parts.push(skin(place(new THREE.BoxGeometry(w, h, d), x, y, z), 'wood', new THREE.Color().setScalar(between(0.78, 1.05))));
  const half = width / 2 - 0.1;
  for (let i = 0; i < 20; i++) board(0.145, 1.34, 0.022, -half + 0.08 + (i * (half * 2 - 0.16)) / 19, 0.79, 0.09);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) board(0.022, 1.34, 0.145, side * half, 0.79, 0.2 + i * 0.165);
    for (const z of [0.05, 1.12]) board(0.09, 1.5, 0.09, side * half, 0.82, z);
    parts.push(skin(place(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 8), side * 0.42, 1.25, 0.04), 'metal', 0x9a9fa3));
  }
  for (const y of [0.35, 1.25]) board(half * 2, 0.08, 0.03, 0, y, 0.064);
  parts.push(skin(place(new THREE.BoxGeometry(1.24, 0.66, 0.03), 0, 2.12, 0.075), 'metal'));
  parts.push(skin(place(new THREE.PlaneGeometry(1.2, 0.62), 0, 2.12, 0.093), 'sign'));
  for (const x of BIN_OFFSETS) parts.push(...binBody(x));
  return mergeGeometries(parts);
}
