// Pour construire les modèles des objets rares : des formes simples, colorées sans texture.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const GOLD = 0xe8b32c;
export const STEEL = 0xb9c0c6;
export const BLACK = 0x1d1f22;

/** Une forme d'une couleur. `at` : position, `turn` : rotation en radians, `scale` : étirement, chacun [x, y, z]. */
export function part(geometry, color, { at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1] } = {}) {
  const result = geometry.index ? geometry.toNonIndexed() : geometry;
  result.deleteAttribute('uv');
  result.scale(...scale).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(...at);
  const tint = new THREE.Color(color);
  const colors = new Float32Array(result.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
  return result.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

export const ball = (radius) => new THREE.SphereGeometry(radius, 20, 14);
export const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);
/** Cylindre debout. `top` et `bottom` : rayons. */
export const cylinder = (top, bottom, height) => new THREE.CylinderGeometry(top, bottom, height, 24);
/** Anneau debout, face à +Z. `arc` : portion du tour, en radians. */
export const ring = (radius, thickness, arc = Math.PI * 2) => new THREE.TorusGeometry(radius, thickness, 10, 28, arc);
/** Objet de révolution. `profile` : liste de [rayon, hauteur], de bas en haut. */
export const lathe = (profile) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28);

/** Assemble les formes en un modèle posé sur le sol, centré à l'origine. `lean` : inclinaison [x, y, z]. */
export function assemble(parts, lean = [0, 0, 0]) {
  const model = mergeGeometries(parts).rotateX(lean[0]).rotateY(lean[1]).rotateZ(lean[2]);
  model.computeBoundingBox();
  const { min, max } = model.boundingBox;
  return model.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2);
}
