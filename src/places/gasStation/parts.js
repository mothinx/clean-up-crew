import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Boîte centrée en (x, z), posée à la hauteur `y`. */
export const box = (width, height, depth, x = 0, y = 0, z = 0) =>
  new THREE.BoxGeometry(width, height, depth).translate(x, y + height / 2, z);

/** Cylindre vertical posé à la hauteur `y`. */
export const cylinder = (top, bottom, height, x = 0, y = 0, z = 0, sides = 16) =>
  new THREE.CylinderGeometry(top, bottom, height, sides).translate(x, y + height / 2, z);

/** Boîte entre deux coins du sol. */
export const block = ({ minX, maxX, minZ, maxZ }, bottom, top) =>
  box(maxX - minX, top - bottom, maxZ - minZ, (minX + maxX) / 2, bottom, (minZ + maxZ) / 2);

/** Tuyau souple qui passe par des points [x, y, z]. */
export const hose = (points, radius) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point))), 14, radius, 6);

/** UV en mètres selon l'orientation de chaque face, `size` mètres par répétition. */
function projectUV(geometry, size) {
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs);
    if (ny >= nx && ny >= nz) uv.setXY(i, x / size, z / size);
    else uv.setXY(i, (nx > nz ? z : x) / size, y / size);
  }
}

/** Rassemble les pièces par matière : un seul draw call chacune. Chaque pièce garde sa couleur. */
export class Builder {
  #parts = new Map();

  /** `metres` : taille d'une répétition de la texture, ou null pour garder les UV de la pièce. */
  add(material, geometry, color = 0xffffff, metres = null) {
    if (metres) projectUV(geometry, metres);
    const { count } = geometry.attributes.position;
    const { r, g, b } = new THREE.Color(color);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (!this.#parts.has(material)) this.#parts.set(material, []);
    this.#parts.get(material).push(geometry);
  }

  /** Une géométrie par matière. */
  merge() {
    return new Map([...this.#parts].map(([name, list]) => [name, mergeGeometries(list)]));
  }
}
