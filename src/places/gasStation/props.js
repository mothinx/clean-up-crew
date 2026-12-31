import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from '../../random.js';
import { box, cylinder, hose } from './parts.js';
import { GOLD, NAVY, panel } from './signs.js';

const STEEL = 0x8d9498;
const DARK = 0x24282b;
const RUBBER = 0x1b1c1d;
const CHROME = 0xb9bfc2;

/**
 * Mobilier de la station. Pour en ajouter un : une entrée ici, puis sa place dans PROPS (layout.js).
 * size : [largeur, hauteur, profondeur] de la boîte qui bloque le joueur et que visent les outils, ou null pour un
 * objet qu'on enjambe. build(put) : ajoute ses pièces, posées sur le sol autour de (0, 0). put(matière, forme, couleur).
 */
export const PROP_MODELS = {
  gasCage: {
    size: [1.7, 1.6, 0.6],
    build(put) {
      put('paint', box(1.7, 0.08, 0.6), DARK);
      put('paint', box(1.7, 0.06, 0.6, 0, 1.54), DARK);
      for (const x of [-0.83, 0, 0.83]) for (const z of [-0.28, 0.28]) put('paint', box(0.04, 1.5, 0.04, x, 0.06, z), DARK);
      for (let x = -0.75; x < 0.8; x += 0.1) put('paint', box(0.012, 1.46, 0.012, x, 0.08, 0.29), STEEL);
      for (const y of [0.08, 0.8]) {
        if (y > 0.1) put('paint', box(1.62, 0.03, 0.54, 0, y - 0.03), STEEL);
        for (const x of [-0.6, -0.2, 0.2, 0.6]) {
          put('paint', new THREE.CapsuleGeometry(0.15, 0.3, 4, 12).translate(x, y + 0.3, 0), x > 0 ? 0x2f6fa3 : 0xc8622c);
          put('paint', cylinder(0.05, 0.06, 0.08, x, y + 0.57, 0, 8), CHROME);
        }
      }
      put('sign', panel('gas', 0.7, 0.36).translate(0, 1.32, 0.31));
    },
  },
  freezer: {
    size: [1.5, 1.05, 0.7],
    build(put) {
      put('paint', box(1.5, 0.86, 0.66, 0, 0.08), 0xe6eaeb);
      put('paint', box(1.4, 0.08, 0.6), DARK);
      put('paint', box(1.54, 0.05, 0.7, 0, 0.94), STEEL);
      put('paint', box(1.4, 0.03, 0.58, 0, 0.99), 0x9fc4d2);
      put('sign', panel('ice', 1.2, 0.62).translate(0, 0.52, 0.335));
    },
  },
  tyres: {
    size: [0.7, 0.9, 0.7],
    build(put) {
      for (let n = 0; n < 4; n++) {
        const shift = ((n * 7) % 3 - 1) * 0.02;
        const tyre = [[0.19, 0], [0.31, 0.01], [0.34, 0.05], [0.34, 0.16], [0.31, 0.2], [0.19, 0.21], [0.19, 0]];
        put('paint', new THREE.LatheGeometry(tyre.map(([r, y]) => new THREE.Vector2(r, y)), 24).translate(shift, n * 0.22, -shift), RUBBER);
      }
    },
  },
  drum: {
    size: [0.62, 0.9, 0.62],
    build(put) {
      put('paint', cylinder(0.29, 0.29, 0.88), 0x35588a);
      for (const y of [0, 0.29, 0.58, 0.86]) put('paint', cylinder(0.31, 0.31, 0.03, 0, y), 0x2a4870);
      put('paint', cylinder(0.04, 0.04, 0.03, 0.14, 0.88, 0.08, 8), CHROME);
    },
  },
  airPost: {
    size: [0.6, 1.55, 0.45],
    build(put) {
      put('paint', box(0.6, 0.08, 0.45), 0x77797a);
      put('paint', box(0.5, 1.4, 0.36, 0, 0.08), 0x2a7f9e);
      put('paint', box(0.54, 0.06, 0.4, 0, 1.48), 0xe6eaeb);
      put('paint', cylinder(0.11, 0.11, 0.02, 0, 0, 0, 20).rotateX(Math.PI / 2).translate(0, 1.2, 0.18), 0xf2f2ee);
      put('paint', box(0.012, 0.09, 0.008, 0.02, 1.2, 0.205), 0xa8332a);
      put('paint', new THREE.TorusGeometry(0.17, 0.022, 6, 20).translate(0, 0.72, 0.21), RUBBER);
      put('paint', new THREE.TorusGeometry(0.14, 0.022, 6, 20).translate(0.01, 0.7, 0.235), RUBBER);
    },
  },
  planter: {
    size: [5, 0.75, 1],
    build(put) {
      put('concrete', box(5, 0.42, 1), 0xd8d4c8, 4);
      put('paint', box(4.84, 0.03, 0.84, 0, 0.4), 0x4a3b2e);
      const random = createRandom(12);
      for (let n = 0; n < 11; n++) {
        const bush = new THREE.SphereGeometry(0.3 + random() * 0.09, 10, 7);
        const { position } = bush.attributes;
        for (let i = 0; i < position.count; i++) {
          // Même bosse pour deux sommets au même endroit, sinon la boule se fend.
          const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
          const bump = 1 + 0.13 * Math.sin(x * 23 + n) * Math.cos(y * 19 + z * 21);
          position.setXYZ(i, x * bump, y * bump * 0.85, z * bump);
        }
        bush.computeVertexNormals();
        put('paint', bush.translate(-2.1 + n * 0.42, 0.55, (random() - 0.5) * 0.16), [0x4d6338, 0x57703f, 0x43583a][n % 3]);
      }
    },
  },
  cone: {
    size: null,
    build(put) {
      put('paint', box(0.36, 0.03, 0.36), 0x2b2b2b);
      put('paint', cylinder(0.025, 0.13, 0.52, 0, 0.03), 0xd9572b);
      put('paint', cylinder(0.068, 0.092, 0.1, 0, 0.24), 0xeeeeea);
    },
  },
  bucket: {
    size: [0.45, 1.1, 0.4],
    build(put) {
      put('paint', box(0.42, 0.75, 0.34), NAVY);
      put('paint', box(0.46, 0.04, 0.38, 0, 0.75), GOLD);
      put('paint', cylinder(0.012, 0.012, 0.6, 0.1, 0.6, 0.04, 6).rotateZ(-0.12), CHROME);
      put('paint', box(0.2, 0.04, 0.03, 0.24, 1.17, 0.04), RUBBER);
      put('paint', box(0.2, 0.14, 0.02, -0.08, 0.5, 0.18), 0xe9e7df);
    },
  },
};

/** Pompe à essence, visible des deux côtés. Le socle est à la hauteur 0. */
export function buildPump(put) {
  put('paint', box(1, 0.12, 0.5), DARK);
  put('paint', box(0.94, 1.1, 0.44, 0, 0.12), 0xe3e5e3);
  put('paint', box(1, 0.6, 0.5, 0, 1.22), NAVY);
  put('paint', box(1.04, 0.05, 0.54, 0, 1.82), GOLD);
  for (const side of [0, Math.PI]) {
    const face = (material, geometry, color) => put(material, geometry.rotateY(side), color);
    face('sign', panel('screen', 0.46, 0.54).translate(0, 1.52, 0.256));
    face('paint', box(0.8, 0.03, 0.02, 0, 0.5, 0.225), STEEL);
    [0x3f8f56, 0x3d6a9e, 0x2b2b2b].forEach((color, i) => {
      const x = -0.3 + i * 0.3;
      face('paint', box(0.14, 0.32, 0.04, x, 0.76, 0.225), DARK);
      face('paint', box(0.06, 0.2, 0.07, x, 0.86, 0.27), color);
      face('paint', box(0.03, 0.05, 0.12, x, 1.02, 0.28), CHROME);
      face('paint', hose([[x, 0.88, 0.29], [x + 0.03, 0.55, 0.36], [x + 0.08, 0.3, 0.33], [x + 0.12, 0.55, 0.25], [x + 0.12, 1.2, 0.235]], 0.014), RUBBER);
    });
  }
}

/** Forme découpée de profil (points [z, y]), épaisse de `width` et centrée en X. */
function extruded(points, width, bevel) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const depth = width - bevel * 2;
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, steps: 1 });
  return mergeVertices(geometry.translate(0, 0, -depth / 2).rotateY(-Math.PI / 2));
}

export const CAR_SIZE = { width: 1.75, length: 4.1, height: 1.45 };

/** Petite voiture garée, l'avant vers +Z. */
export function buildCar(put) {
  const body = [[-1.98, 0.32], [1.95, 0.3], [2, 0.55], [1.9, 0.72], [1.05, 0.88], [-1.9, 0.92], [-2.02, 0.7]];
  const cabin = [[-1.85, 0.88], [1.05, 0.86], [0.35, 1.36], [-1.45, 1.38]];
  put('paint', extruded(body, 1.72, 0.06), 0xa53b2e);
  put('paint', extruded(cabin, 1.46, 0.07), 0x1c2329);
  put('paint', extruded([[-1.52, 1.36], [0.36, 1.35], [0.28, 1.42], [-1.42, 1.44]], 1.38, 0.05), 0xa53b2e);
  for (const x of [-0.755, 0.755]) put('paint', box(0.03, 0.5, 0.09, x, 0.88, -0.45), 0xa53b2e);
  for (const z of [-1.25, 1.28]) {
    for (const x of [-0.8, 0.8]) {
      const wheel = (radius, width, color) => put('paint', new THREE.CylinderGeometry(radius, radius, width, 20).rotateZ(Math.PI / 2).translate(x, 0.31, z), color);
      wheel(0.36, 0.17, 0x15181a);
      wheel(0.31, 0.2, RUBBER);
      wheel(0.19, 0.215, CHROME);
    }
  }
  for (const x of [-0.6, 0.6]) {
    put('paint', box(0.34, 0.13, 0.06, x, 0.6, 1.99), 0xeef0ea);
    put('paint', box(0.26, 0.16, 0.06, x, 0.66, -2.05), 0x8c1f1a);
  }
  for (const z of [2.04, -2.05]) {
    put('paint', box(1.5, 0.12, 0.08, 0, 0.32, z - Math.sign(z) * 0.02), DARK);
    put('paint', box(0.46, 0.1, 0.02, 0, 0.46, z + Math.sign(z) * 0.03), 0xf2f2ee);
  }
  for (const x of [-0.93, 0.93]) put('paint', box(0.14, 0.1, 0.07, x, 0.92, 0.7), DARK);
}
