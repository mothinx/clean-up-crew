import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tint } from '../tools/parts.js';

/** Dessine une texture. Les coordonnées sont en pixels. */
export function drawTexture(width, height, draw, { color = true, anisotropy = 8 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

/**
 * Rassemble des pièces par matière : un seul draw call par matière. `keepColor` garde les couleurs déjà posées,
 * `parent` est le repère dans lequel `at` et `turn` sont donnés.
 */
export class Kit {
  #parts = new Map();

  add(material, geometry, { at = [0, 0, 0], turn = [0, 0, 0], color = 0xffffff, shade, keepColor = false, parent } = {}) {
    const piece = geometry.index ? geometry.toNonIndexed() : geometry;
    if (!keepColor) tint(piece, color, shade);
    piece.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)).setPosition(...at));
    if (parent) piece.applyMatrix4(parent);
    if (!this.#parts.has(material)) this.#parts.set(material, []);
    this.#parts.get(material).push(piece);
    return this;
  }

  /** `materials` : { nom: matière }, avec `vertexColors` pour garder les couleurs des pièces. */
  build(materials) {
    const group = new THREE.Group();
    for (const [name, pieces] of this.#parts) {
      const mesh = new THREE.Mesh(mergeGeometries(pieces), materials[name]);
      mesh.castShadow = mesh.receiveShadow = !materials[name].transparent;
      mesh.name = name;
      group.add(mesh);
    }
    return group;
  }
}

/** Surface courbe : `point(i, j)` donne [x, y, z, u, v] en chaque nœud. `flip` retourne la face visible. */
export function sheet(columns, rows, point, flip = false) {
  const positions = [];
  const uvs = [];
  const index = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const [x, y, z, u, v] = point(i, j);
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const a = j * (columns + 1) + i;
      const c = a + columns + 1;
      if (flip) index.push(a, c, a + 1, a + 1, c, c + 1);
      else index.push(a, a + 1, c, a + 1, c + 1, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Plan dont les UV couvrent un rectangle de l'image : `cell` en pixels depuis le haut, `image` sa taille. */
export function label(width, height, cell, image) {
  const geometry = new THREE.PlaneGeometry(width, height);
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (cell.x + uv.getX(i) * cell.width) / image.width, 1 - (cell.y + (1 - uv.getY(i)) * cell.height) / image.height);
  }
  return geometry;
}

/** Panneau imprimé : un peu lumineux, pour rester lisible à l'ombre. */
export const printed = (map) =>
  new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.28 });
