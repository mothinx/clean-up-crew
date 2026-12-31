import * as THREE from 'three';
import { createRandom } from './random.js';
import { StainMask } from './stainMask.js';
import { HALF_LENGTH, HALF_WIDTH, HOUSE, groundHeight } from './world.js';

const SIZE = 256;
// Sous ce seuil, le reste disparaît tout seul : pas de chasse au dernier pixel.
const CLEAN_THRESHOLD = 0.12;

/** `tool` : l'outil le plus efficace. Les autres marchent aussi, mais lentement. */
export const STAIN_TYPES = {
  moss: { name: 'Mousse', tool: 'washer', color: [44, 58, 30], roughness: 1 },
  graffiti: { name: 'Graffiti', tool: 'washer', color: [190, 50, 110], roughness: 0.7 },
  dust: { name: 'Poussière et feuilles', tool: 'broom', color: [150, 122, 82], roughness: 1 },
  mud: { name: 'Boue', tool: 'mop', color: [52, 34, 20], roughness: 0.3 },
};

const FRONT = HOUSE.z - HOUSE.depth / 2;
const SIDE = HOUSE.width / 2;
const floor = (type, x, z, size) => ({ type, size, position: [x, groundHeight(z), z], floor: true });
// `facing` : direction vers laquelle le mur est tourné.
const FACING = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };
const onWall = (type, facing, x, y, z, size, tag) => ({ type, size, position: [x, y, z], angle: FACING[facing], tag });
const tag = (text, ...paint) => ({ text, paint });

export const STAINS = [
  onWall('graffiti', 'south', -12.68, 1.35, -FRONT, 1.6, tag('CRASS', 226, 150, 36)),
  onWall('moss', 'east', -14 + SIDE, 1.4, -11, 2.4),
  onWall('graffiti', 'west', 0 - SIDE, 1.6, -11.6, 2.6, tag('BEURK', 38, 128, 190)),
  onWall('moss', 'south', 3.2, 1.0, -FRONT, 1.9),
  onWall('graffiti', 'west', 14 - SIDE, 1.5, -10.6, 2.4, tag('SALE', 206, 52, 120)),
  onWall('moss', 'north', -15.6, 1.3, FRONT, 2.2),
  onWall('graffiti', 'north', -1.32, 1.4, FRONT, 1.6, tag('ZONE', 70, 160, 90)),
  onWall('moss', 'east', 0 + SIDE, 1.3, 11.4, 2.4),
  onWall('graffiti', 'west', HALF_LENGTH, 1.5, 1.2, 2.8, tag('POUAH', 128, 84, 190)),
  onWall('moss', 'south', -7, 1.4, -HALF_WIDTH, 2.4),
  floor('dust', -15, 1.6, 2.4),
  floor('dust', -4, 5.2, 2.1),
  floor('dust', 9.5, -5.2, 2.1),
  floor('dust', 16, 2, 2.6),
  floor('dust', 7, 14.6, 2.4),
  floor('mud', -9.5, -2.2, 2.4),
  floor('mud', -17.5, 5.2, 2.0),
  floor('mud', 1.5, 0.8, 2.8),
  floor('mud', 11.2, 5.2, 2.0),
  floor('mud', -2.6, -5.2, 2.0),
];

const rgba = ([r, g, b], alpha) => `rgba(${r | 0},${g | 0},${b | 0},${alpha})`;

function blobs(ctx, random, color, { count, spread, radius, alpha }) {
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * spread;
    const x = SIZE / 2 + Math.cos(angle) * distance;
    const y = SIZE / 2 + Math.sin(angle) * distance;
    const r = radius * (0.4 + random() * 0.8);
    const light = 0.75 + random() * 0.5;
    const tint = color.map((c) => c * light);
    const gradient = ctx.createRadialGradient(x, y, r * 0.3, x, y, r);
    gradient.addColorStop(0, rgba(tint, alpha));
    gradient.addColorStop(1, rgba(tint, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

const PAINTERS = {
  moss(ctx, random, color) {
    blobs(ctx, random, color, { count: 70, spread: 82, radius: 34, alpha: 0.5 });
    for (let i = 0; i < 12; i++) {
      const x = 55 + random() * 146;
      const y = 120 + random() * 30;
      const drip = ctx.createLinearGradient(0, y, 0, 245);
      drip.addColorStop(0, rgba(color, 0.7));
      drip.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = drip;
      ctx.fillRect(x, y, 3 + random() * 8, 245 - y);
    }
    blobs(ctx, random, [104, 122, 58], { count: 160, spread: 95, radius: 7, alpha: 0.7 });
  },
  graffiti(ctx, random, _color, { text: letters, paint: main }) {
    blobs(ctx, random, main, { count: 26, spread: 70, radius: 44, alpha: 0.2 });
    ctx.save();
    ctx.translate(SIZE / 2, SIZE / 2);
    ctx.rotate(-0.12 + random() * 0.1);
    ctx.font = `900 ${letters.length > 4 ? 66 : 80}px Impact, "Arial Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#1d1b22';
    ctx.strokeText(letters, 0, 0, 215);
    ctx.fillStyle = rgba(main, 1);
    ctx.fillText(letters, 0, 0, 215);
    ctx.restore();
    ctx.fillStyle = '#1d1b22';
    for (let i = 0; i < 7; i++) ctx.fillRect(45 + random() * 165, 150, 3, 20 + random() * 55);
  },
  dust(ctx, random, color) {
    blobs(ctx, random, color, { count: 60, spread: 75, radius: 40, alpha: 0.32 });
    const leaves = [[150, 84, 34], [176, 122, 44], [98, 66, 36], [120, 112, 52]];
    for (let i = 0; i < 90; i++) {
      const angle = random() * Math.PI * 2;
      const distance = Math.sqrt(random()) * 105;
      ctx.fillStyle = rgba(leaves[Math.floor(random() * 4)], 0.95);
      ctx.beginPath();
      ctx.ellipse(SIZE / 2 + Math.cos(angle) * distance, SIZE / 2 + Math.sin(angle) * distance,
        5 + random() * 5, 2 + random() * 3, random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  mud(ctx, random, color) {
    blobs(ctx, random, color, { count: 80, spread: 66, radius: 38, alpha: 0.75 });
    blobs(ctx, random, color, { count: 40, spread: 110, radius: 13, alpha: 0.95 });
  },
};

function paintStain(type, seed, tagStyle) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { color } = STAIN_TYPES[type];
  PAINTERS[type](ctx, createRandom(seed), color, tagStyle);
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
  for (let i = 0; i < data.length; i += 4) {
    // Les pixels vides prennent la couleur de la tache, sinon le filtrage crée un liseré noir.
    if (data[i + 3] === 0) data.set(color, i);
  }
  return new Uint8Array(data.buffer);
}

class Stain {
  #local = new THREE.Vector3();

  constructor({ type, size, position, angle = 0, floor: isFloor, tag: tagStyle }, index) {
    this.type = STAIN_TYPES[type];
    this.size = size;
    this.clean = false;
    this.mask = new StainMask(paintStain(type, index + 1, tagStyle), SIZE);
    this.texture = new THREE.DataTexture(this.mask.data, SIZE, SIZE);
    this.texture.flipY = true;
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.generateMipmaps = true;
    this.texture.anisotropy = 4;
    this.texture.needsUpdate = true;
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size).translate(0, 0, 0.012),
      new THREE.MeshStandardMaterial({
        map: this.texture,
        roughness: this.type.roughness,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    this.mesh.position.fromArray(position);
    if (isFloor) this.mesh.rotation.x = -Math.PI / 2;
    else this.mesh.rotation.y = angle;
    this.mesh.receiveShadow = true;
    this.mesh.updateMatrixWorld();
  }

  // Coordonnées (0 à 1) du point sur l'image, ou null si le point n'est pas sur ce plan.
  #project(point) {
    const local = this.mesh.worldToLocal(this.#local.copy(point));
    if (Math.abs(local.z) > 0.2) return null;
    return { u: local.x / this.size + 0.5, v: 0.5 - local.y / this.size };
  }

  get cleanedPercent() {
    return this.mask.cleanedPercent(CLEAN_THRESHOLD);
  }

  // Toute la surface de la tache compte, même déjà nettoyée : sinon le pourcentage clignoterait sous l'outil.
  contains(point) {
    if (!this.mesh.visible) return false;
    const uv = this.#project(point);
    return uv !== null && uv.u >= 0 && uv.u < 1 && uv.v >= 0 && uv.v < 1;
  }

  scrub(point, radius, amount) {
    if (this.clean) return;
    const uv = this.#project(point);
    if (!uv || !this.mask.erase(uv.u, uv.v, radius / this.size, amount)) return;
    this.texture.needsUpdate = true;
    if (this.mask.remaining < CLEAN_THRESHOLD) this.clean = true;
  }

  update(dt) {
    if (!this.clean || !this.mesh.visible) return;
    this.mesh.material.opacity -= dt * 3;
    if (this.mesh.material.opacity <= 0) this.mesh.visible = false;
  }

  reset() {
    this.mask.reset();
    this.texture.needsUpdate = true;
    this.clean = false;
    this.mesh.visible = true;
    this.mesh.material.opacity = 1;
  }
}

export function createStains(scene) {
  const stains = STAINS.map((definition, index) => new Stain(definition, index));
  for (const stain of stains) scene.add(stain.mesh);
  return stains;
}
