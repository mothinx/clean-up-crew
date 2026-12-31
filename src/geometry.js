// Formes communes aux bâtiments : pièces fusionnées par matière, boîtes et murs percés, avec des UV en mètres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Rassemble des pièces par matériau. Chaque sommet porte une couleur : teinte et ombre douce. */
export class Builder {
  #parts = new Map();

  /** `shade(y, x, z)` : clarté d'un sommet, dans le repère de la pièce avant `matrix`. */
  add(material, geometry, matrix, color = 0xffffff, shade = null) {
    const { position } = geometry.attributes;
    const tint = new THREE.Color(color);
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const light = shade ? shade(position.getY(i), position.getX(i), position.getZ(i)) : 1;
      colors.set([tint.r * light, tint.g * light, tint.b * light], i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (!this.#parts.has(material)) this.#parts.set(material, []);
    this.#parts.get(material).push(geometry.applyMatrix4(matrix));
  }

  get materials() {
    return [...this.#parts.keys()];
  }

  has(material) {
    return this.#parts.has(material);
  }

  merge(material) {
    return mergeGeometries(this.#parts.get(material));
  }
}

export const place = (x, y, z, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);

// Boîte dont les UV sont en mètres.
export function box(width, height, depth) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const faces = [[depth, height], [depth, height], [width, depth], [width, depth], [width, height], [width, height]];
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = faces[Math.floor(i / 4)];
    uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  }
  return geometry;
}

/** Faces planes, chacune donnée par ses sommets dans le sens inverse des aiguilles d'une montre et leurs UV. */
export function polygons(faces) {
  const positions = [];
  const uvs = [];
  const index = [];
  for (const points of faces) {
    const first = positions.length / 3;
    for (const [x, y, z, u, v] of points) {
      positions.push(x, y, z);
      uvs.push(u, v);
    }
    for (let i = 2; i < points.length; i++) index.push(first, first + i - 1, first + i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Mur plan percé d'ouvertures `{ x, y, width, height }` (x, y : centre). */
export function wallPanel(width, bottom, top, openings, levels = []) {
  const inside = (value, min, max) => value > min && value < max;
  const cuts = (values, min, max) =>
    [...new Set([min, ...values.filter((value) => inside(value, min, max)), max])].sort((a, b) => a - b);
  const xs = cuts(openings.flatMap((o) => [o.x - o.width / 2, o.x + o.width / 2]), -width / 2, width / 2);
  const ys = cuts([...levels, ...openings.flatMap((o) => [o.y - o.height / 2, o.y + o.height / 2])], bottom, top);
  const faces = [];
  for (let i = 1; i < xs.length; i++) {
    for (let j = 1; j < ys.length; j++) {
      const [x0, x1, y0, y1] = [xs[i - 1], xs[i], ys[j - 1], ys[j]];
      const open = openings.some((o) =>
        Math.abs((x0 + x1) / 2 - o.x) < o.width / 2 && Math.abs((y0 + y1) / 2 - o.y) < o.height / 2);
      if (!open) faces.push([[x0, y0, 0, x0, y0], [x1, y0, 0, x1, y0], [x1, y1, 0, x1, y1], [x0, y1, 0, x0, y1]]);
    }
  }
  return polygons(faces);
}

/** Épaisseur du mur visible autour d'une ouverture en retrait de `recess`. */
export function reveal(width, height, recess) {
  const x = width / 2;
  const y = height / 2;
  const d = recess;
  return polygons([
    [[-x, -y, 0, d, 0], [-x, -y, -d, 0, 0], [-x, y, -d, 0, height], [-x, y, 0, d, height]],
    [[x, -y, -d, d, 0], [x, -y, 0, 0, 0], [x, y, 0, 0, height], [x, y, -d, d, height]],
    [[-x, y, -d, 0, d], [x, y, -d, width, d], [x, y, 0, width, 0], [-x, y, 0, 0, 0]],
    [[-x, -y, 0, 0, d], [x, -y, 0, width, d], [x, -y, -d, width, 0], [-x, -y, -d, 0, 0]],
  ]);
}
