// La ville au loin : maisons voisines, immeubles et gratte-ciel, hors de portée du joueur.
// Tout tient en un seul maillage et une seule texture : un draw call, sans ombre ni collision.
import * as THREE from 'three';
import { createRandom } from './random.js';

const STREET = 13; // Demi-largeur laissée libre dans l'axe de la rue, qui se prolonge au loin.
const DOWNTOWN = 0; // Direction du centre-ville (radians) : au bout de la rue, face au départ.
const MAX_HAZE = 0.8; // Même très loin, une silhouette reste visible.
const SUN = new THREE.Vector3(-14, 26, 12).normalize(); // Même direction que le soleil de world.js.

// Chaque façade est une grille de CELLS × CELLS fenêtres, répétée sur les bâtiments.
const CELLS = 8;
const SIZE = 256;
const CELL = SIZE / CELLS;

const grey = (value) => `rgb(${value},${value},${value})`;
const glass = (random) => {
  const v = 62 + random() * 34 + (random() < 0.12 ? 45 : 0); // Quelques vitres reflètent le ciel.
  return `rgb(${v * 0.9},${v},${v * 1.1})`;
};
const windows = (wall, x, y, width, height) => (ctx, random) => {
  ctx.fillStyle = grey(wall);
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < CELLS * CELLS; i++) {
    const left = (i % CELLS) * CELL + x;
    const top = Math.floor(i / CELLS) * CELL + y;
    ctx.fillStyle = glass(random);
    ctx.fillRect(left, top, width, height);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; // Ombre du linteau
    ctx.fillRect(left, top, width, 2);
  }
};

const FACADES = {
  plain(ctx, random) {
    for (let i = 0; i < 1024; i++) {
      ctx.fillStyle = grey(218 + random() * 20);
      ctx.fillRect((i % 32) * 8, Math.floor(i / 32) * 8, 8, 8);
    }
  },
  curtain: windows(170, 1, 3, CELL - 2, CELL - 4),
  ribbon: windows(222, 0, 10, CELL - 1, 15),
  flats: windows(226, 9, 8, 14, 16),
  balconies(ctx, random) {
    windows(214, 4, 5, 24, 20)(ctx, random);
    for (let y = 0; y < SIZE; y += CELL) {
      ctx.fillStyle = grey(240);
      ctx.fillRect(0, y + 17, SIZE, 10);
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(0, y + 27, SIZE, 3);
    }
  },
  house(ctx, random) {
    windows(226, 8, 8, 16, 15)(ctx, random);
    ctx.fillStyle = grey(245);
    for (let i = 0; i < CELLS * CELLS; i++) {
      const x = (i % CELLS) * CELL;
      const y = Math.floor(i / CELLS) * CELL;
      ctx.fillRect(x + 15, y + 8, 2, 15);
      ctx.fillRect(x + 6, y + 23, 20, 2);
    }
  },
  roof(ctx, random) {
    for (let i = 0; i < 512; i++) {
      ctx.fillStyle = grey(195 + random() * 45);
      ctx.fillRect((i % 16) * 16, Math.floor(i / 16) * 8, 15, 7);
    }
  },
};
const LAYERS = Object.fromEntries(Object.keys(FACADES).map((name, index) => [name, index]));

function createFacades(anisotropy) {
  const random = createRandom(31);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const layerBytes = SIZE * SIZE * 4;
  const painters = Object.values(FACADES);
  const data = new Uint8Array(layerBytes * painters.length);
  painters.forEach((paint, layer) => {
    ctx.fillStyle = grey(150);
    ctx.fillRect(0, 0, SIZE, SIZE);
    paint(ctx, random);
    data.set(ctx.getImageData(0, 0, SIZE, SIZE).data, layer * layerBytes);
  });
  const texture = new THREE.DataArrayTexture(data, SIZE, SIZE, painters.length);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

/** Accumule des faces, avec leur teinte déjà éclairée : la lumière ne coûte rien au rendu. */
class Builder {
  positions = [];
  colors = [];
  uvs = []; // u, v, couche de la texture
  indices = [];

  /** Polygone convexe, sommets en sens antihoraire vu de l'extérieur. */
  face(points, uvs, layer, tint) {
    const [a, b, c] = points;
    const normal = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    const light = 0.62 + 0.16 * normal.y + 0.42 * Math.max(0, normal.dot(SUN));
    const first = this.positions.length / 3;
    points.forEach((point, i) => {
      this.positions.push(point.x, point.y, point.z);
      this.colors.push(tint.r * light, tint.g * light, tint.b * light);
      this.uvs.push(uvs[i][0], uvs[i][1], LAYERS[layer]);
      if (i >= 2) this.indices.push(first, first + i - 1, first + i);
    });
  }

  /** Volume vertical sur un contour au sol, avec un nombre entier de fenêtres par façade. */
  prism(outline, bottom, top, { layer, tint, cell = [3, 3.4], shift = 0, roof = tint }) {
    const floors = Math.max(1, Math.round((top - bottom) / cell[1])) / CELLS;
    outline.forEach(([x0, z0], i) => {
      const [x1, z1] = outline[(i + 1) % outline.length];
      const left = shift / CELLS;
      const right = left + Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / cell[0])) / CELLS;
      this.face(
        [new THREE.Vector3(x0, bottom, z0), new THREE.Vector3(x1, bottom, z1), new THREE.Vector3(x1, top, z1), new THREE.Vector3(x0, top, z0)],
        [[left, 0], [right, 0], [right, floors], [left, floors]], layer, tint);
    });
    this.face(outline.map(([x, z]) => new THREE.Vector3(x, top, z)), outline.map(([x, z]) => [x / 40, z / 40]), 'plain', roof);
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('facade', new THREE.Float32BufferAttribute(this.uvs, 3));
    geometry.setIndex(this.indices);
    return geometry;
  }
}

/** Contour régulier : 4 côtés pour un rectangle, plus pour une tour ronde. */
function outline(x, z, width, depth, turn = 0, sides = 4) {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const scale = sides === 4 ? Math.SQRT1_2 : 0.5;
  return Array.from({ length: sides }, (_, i) => {
    const angle = Math.PI / 4 - (i * 2 * Math.PI) / sides;
    const px = Math.cos(angle) * width * scale;
    const pz = Math.sin(angle) * depth * scale;
    return [x + px * cos + pz * sin, z - px * sin + pz * cos];
  });
}

const colors = (...values) => values.map((value) => new THREE.Color(value));
const HOUSE_WALLS = colors(0xa87a6c, 0xcfc9bb, 0xa3a19e, 0xb9a58c, 0xd8d4ca);
const HOUSE_ROOFS = colors(0x6a686c, 0x7d5a4e, 0x5d6066);
const FLAT_WALLS = colors(0xc9c2b4, 0xa98474, 0xb5b7b8, 0xd6d1c5, 0x9c948a);
const TOWER_WALLS = colors(0x9fb4c4, 0xb9c2c7, 0xcabfae, 0x8ea3a8, 0xd3d2cd, 0x8d97a6);
const [ROOF_GREY, GROUND, METAL, LEAVES] = colors(0x8b8d8e, 0x7e807d, 0x6b7074, 0x6f7a5c);

export function createSkylineGeometry() {
  const random = createRandom(2026);
  const between = (min, max) => min + random() * (max - min);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const builder = new Builder();

  // Sol, sous le quartier : il ne se voit que si le regard passe au-dessus du mur d'enceinte.
  builder.face(outline(0, 0, 640, 640).map(([x, z]) => new THREE.Vector3(x, -0.5, z)), Array(4).fill([0, 0]), 'plain', GROUND);

  function addHouse(x, z, alongX) {
    const width = between(8.5, 11);
    const depth = between(7, 8.5);
    const height = random() < 0.6 ? 5.8 : 3.6;
    const top = height + between(2, 3);
    const turn = alongX ? 0 : Math.PI / 2;
    const tint = pick(HOUSE_WALLS);
    const roof = pick(HOUSE_ROOFS);
    builder.prism(outline(x, z, width, depth, turn), -0.5, height, { layer: 'house', tint, cell: [3, 2.9], shift: Math.floor(random() * CELLS) });

    const at = (px, y, pz) => (alongX ? new THREE.Vector3(x + px, y, z + pz) : new THREE.Vector3(x + pz, y, z - px));
    const w = width / 2;
    const d = depth / 2;
    const eave = 0.4; // Débord du toit
    const drop = height - (eave * (top - height)) / d;
    for (const s of [-1, 1]) {
      builder.face(
        [at(-s * (w + eave), drop, s * (d + eave)), at(s * (w + eave), drop, s * (d + eave)), at(s * (w + eave), top, 0), at(-s * (w + eave), top, 0)],
        [[0, 0], [width / 5, 0], [width / 5, 1], [0, 1]], 'roof', roof);
      builder.face([at(s * w, height, s * d), at(s * w, height, -s * d), at(s * w, top, 0)], [[0, 0], [0.2, 0], [0.1, 0.1]], 'plain', tint);
    }
    const chimney = at(between(-w, w) * 0.6, 0, d * 0.4);
    builder.prism(outline(chimney.x, chimney.z, 0.8, 0.8), height, top + 0.7, { layer: 'plain', tint });
  }

  function addTree(x, z) {
    const radius = between(1.8, 3);
    const height = between(4, 6.5);
    const crown = (y, r) => outline(x, z, r * 2, r * 2, 0, 7).map(([px, pz]) => new THREE.Vector3(px, y, pz));
    const rings = [[-0.5, 0.2], [height - radius, 0.35], [height - radius * 0.5, 1], [height + radius * 0.4, 0.85], [height + radius, 0.25]]
      .map(([y, r]) => crown(y, r * radius));
    const uv = [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]];
    for (let ring = 1; ring < rings.length; ring++) {
      for (let i = 0; i < 7; i++) {
        const next = (i + 1) % 7;
        builder.face([rings[ring - 1][i], rings[ring - 1][next], rings[ring][next], rings[ring][i]], uv, 'plain', LEAVES);
      }
    }
    builder.face(rings.at(-1), Array(7).fill([0, 0]), 'plain', LEAVES);
  }

  function addFlats(x, z, width, depth, height, turn) {
    const tint = pick(FLAT_WALLS);
    const shift = Math.floor(random() * CELLS);
    builder.prism(outline(x, z, width, depth, turn), -0.5, height, { layer: pick(['flats', 'flats', 'balconies', 'ribbon']), tint, shift, roof: ROOF_GREY });
    builder.prism(outline(x, z, width * 0.3, depth * 0.4, turn), height, height + 2.6, { layer: 'plain', tint: ROOF_GREY });
  }

  function addTower(x, z, width, depth, height, turn) {
    const round = random() < 0.15;
    const sides = round ? 14 : 4;
    const style = { layer: pick(['curtain', 'curtain', 'ribbon', 'flats']), tint: pick(TOWER_WALLS), shift: Math.floor(random() * CELLS), roof: ROOF_GREY };
    // Des étages en retrait vers le haut, comme de vrais gratte-ciel.
    const steps = round ? 1 : pick([1, 1, 2, 3]);
    let bottom = -0.5;
    let scale = 1;
    for (let step = 1; step <= steps; step++) {
      const top = step === steps ? height : height * (0.45 + 0.25 * step - (steps === 2 ? 0 : 0.15));
      builder.prism(outline(x, z, width * scale, depth * scale, turn, sides), bottom, top, style);
      bottom = top;
      if (step < steps) scale *= 0.76;
    }
    builder.prism(outline(x, z, width * scale * 0.6, depth * scale * 0.6, turn, sides), height, height + 5, { layer: 'plain', tint: style.tint });
    if (height > 105) builder.prism(outline(x, z, 1.3, 1.3), height + 5, height + between(18, 32), { layer: 'plain', tint: METAL });
  }

  // Maisons voisines, en rangées derrière le mur d'enceinte. La rue continue aux deux bouts.
  for (const side of [-1, 1]) {
    for (const row of [36, 53]) {
      for (let x = -66; x <= 66; x += 13.2) {
        addHouse(x + between(-1, 1), side * (row + between(-1, 1)), true);
        if (random() < 0.7) addTree(x + 6.6, side * (row + between(-5, 5)));
      }
    }
    for (const end of [-1, 1]) {
      for (let x = 41; x <= 67; x += 13) {
        addHouse(end * x, side * 13, true);
        if (random() < 0.7) addTree(end * (x + 6.5), side * between(10, 17));
      }
    }
  }

  // Immeubles puis gratte-ciel, placés au hasard sans se toucher.
  const placed = [];
  function scatter(count, minRadius, maxRadius, size, add) {
    for (let tries = 0, done = 0; done < count && tries < count * 40; tries++) {
      const angle = random() * Math.PI * 2;
      const distance = between(minRadius, maxRadius);
      const x = Math.cos(angle) * distance;
      const z = Math.sin(angle) * distance;
      const [width, depth] = [between(...size), between(...size)];
      const reach = Math.hypot(width, depth) / 2;
      // 1 au centre-ville, 0,35 pour un second quartier d'affaires à l'opposé, 0 entre les deux.
      const facing = Math.cos(angle - DOWNTOWN) ** 3;
      const center = Math.max(facing, -0.35 * facing);
      const blocksStreet = Math.abs(z) < STREET + reach && distance < 230;
      if (blocksStreet || placed.some((other) => Math.hypot(other.x - x, other.z - z) < other.reach + reach + 2)) continue;
      placed.push({ x, z, reach });
      add(x, z, width, depth, center, pick([0, 0, 0, 0.35, -0.5]));
      done++;
    }
  }
  scatter(70, 98, 165, [13, 26], (x, z, width, depth, center, turn) => addFlats(x, z, width, depth, between(11, 26) + center * 10, turn));
  scatter(85, 175, 300, [20, 34], (x, z, width, depth, center, turn) =>
    addTower(x, z, width, depth, between(30, 62) + center * between(25, 95), turn));

  return builder.build();
}

const vertexShader = /* glsl */ `
attribute vec3 facade;
varying vec3 vFacade;
varying vec3 vTint;
varying float vDistance;
void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vFacade = facade;
  vTint = color;
  vDistance = -view.z;
  gl_Position = projectionMatrix * view;
}`;

const fragmentShader = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray facades;
uniform float maxHaze;
varying vec3 vFacade;
varying vec3 vTint;
varying float vDistance;
#ifdef USE_FOG
  uniform vec3 fogColor;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif
void main() {
  gl_FragColor = vec4(texture(facades, vec3(vFacade.xy, floor(vFacade.z + 0.5))).rgb * vTint, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Le brouillard de la scène, mais plafonné pour garder les silhouettes au loin.
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      float haze = 1.0 - exp(-fogDensity * fogDensity * vDistance * vDistance);
    #else
      float haze = smoothstep(fogNear, fogFar, vDistance);
    #endif
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, min(haze, maxHaze));
  #endif
}`;

/** Ajoute la ville au loin. Elle prend la couleur et les distances du brouillard de la scène. */
export function createSkyline(scene, anisotropy) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      facades: { value: createFacades(anisotropy) },
      maxHaze: { value: MAX_HAZE },
    },
    vertexShader,
    fragmentShader,
    vertexColors: true,
    fog: true,
  });
  const mesh = new THREE.Mesh(createSkylineGeometry(), material);
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 1; // Après le quartier : les pixels qu'il cache ne sont pas calculés.
  scene.add(mesh);
  return mesh;
}
