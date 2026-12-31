import * as THREE from 'three';
import { StainMask } from './stainMask.js';
import { createStainMaterial } from './stainMaterial.js';
import { MASK_SIZE as SIZE, paintStain } from './stainPainter.js';
import { HALF_LENGTH, HALF_WIDTH, HOUSE, groundHeight } from './world.js';

// Sous ce seuil, le reste disparaît tout seul : pas de chasse au dernier pixel.
const CLEAN_THRESHOLD = 0.12;

/**
 * `tool` : l'outil le plus efficace. Les autres marchent aussi, mais lentement.
 * `toughName` : son nom quand la tache est tenace, voir upgrades/toughStains.js.
 */
export const STAIN_TYPES = {
  moss: { name: 'Mousse', toughName: 'Mousse tenace', tool: 'washer' },
  graffiti: { name: 'Graffiti', toughName: 'Graffiti tenace', tool: 'washer' },
  dust: { name: 'Poussière et feuilles', toughName: 'Feuilles tenaces', tool: 'broom' },
  mud: { name: 'Boue', toughName: 'Boue tenace', tool: 'mop' },
};

const FRONT = HOUSE.z - HOUSE.depth / 2;
const SIDE = HOUSE.width / 2;
const floor = (type, x, z, size) => ({ type, size, position: [x, groundHeight(z), z], floor: true });
// `facing` : direction vers laquelle le mur est tourné.
const FACING = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };
const onWall = (type, facing, x, y, z, size, tag) => ({ type, size, position: [x, y, z], angle: FACING[facing], tag });
const tag = (text, ...paint) => ({ text, paint });

// `level`, au besoin : la tache est tenace et son outil doit être amélioré à ce niveau.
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

class Stain {
  #local = new THREE.Vector3();

  constructor({ type, size, position, angle = 0, floor: isFloor, tag: tagStyle, level = 0 }, index) {
    this.type = STAIN_TYPES[type];
    this.level = level;
    this.name = level ? this.type.toughName : this.type.name;
    this.size = size;
    this.clean = false;
    const painting = paintStain(type, index + 1, tagStyle);
    this.mask = new StainMask(painting.mask, SIZE);
    const { material, maskTexture } = createStainMaterial(painting, SIZE, { wet: this.type.tool !== 'broom', level });
    this.texture = maskTexture;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size).translate(0, 0, 0.012), material);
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
