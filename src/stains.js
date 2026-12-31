import * as THREE from 'three';
import { StainMask } from './stainMask.js';
import { createStainMaterial } from './stainMaterial.js';
import { MASK_SIZE as SIZE, paintStain } from './stainPainter.js';

// Sous ce seuil, le reste disparaît tout seul : pas de chasse au dernier pixel.
const CLEAN_THRESHOLD = 0.12;

/**
 * `tool` : l'outil le plus efficace. Les autres marchent aussi, mais lentement. Leur paie est dans balance.js.
 * `toughName` : son nom quand la tache est tenace, voir upgrades/toughStains.js.
 */
export const STAIN_TYPES = {
  moss: { name: 'Mousse', toughName: 'Mousse tenace', tool: 'washer' },
  graffiti: { name: 'Graffiti', toughName: 'Graffiti tenace', tool: 'washer' },
  dust: { name: 'Poussière et feuilles', toughName: 'Feuilles tenaces', tool: 'broom' },
  mud: { name: 'Boue', toughName: 'Boue tenace', tool: 'mop' },
};

class Stain {
  #local = new THREE.Vector3();

  constructor(definition, index) {
    const { type, size, position, angle = 0, floor: isFloor, tag: tagStyle, level = 0 } = definition;
    this.definition = definition;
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

  dispose() {
    const { material, geometry } = this.mesh;
    this.mesh.removeFromParent();
    for (const texture of [material.map, material.normalMap, this.texture]) texture.dispose();
    material.dispose();
    geometry.dispose();
  }
}

/** `definitions` : les taches d'un contrat, voir src/contracts/. */
export function createStains(scene, definitions) {
  const stains = definitions.map((definition, index) => new Stain(definition, index));
  for (const stain of stains) scene.add(stain.mesh);
  return stains;
}
