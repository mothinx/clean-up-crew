// Objets posés au sol de la ruelle. Chaque modèle donne son encombrement `size` [largeur, hauteur, profondeur], qui sert
// d'obstacle et de surface visée, et `build(put)`, qui le dessine centré sur l'origine, le dos vers -Z.
import * as THREE from 'three';
import { box, place } from '../../geometry.js';

const WOOD = 0xa98a62;
const CARDBOARD = 0xb08a5c;
const METAL = 0x8c9296;
const RUBBER = 0x26282a;
const cylinder = (radius, height, sides = 18) => new THREE.CylinderGeometry(radius, radius, height, sides);

const dumpster = {
  size: [2.3, 1.35, 1.15],
  build(put) {
    const green = 0x3f6350;
    const dark = 0x2f4b3d;
    put('paint', box(2.1, 0.95, 1), place(0, 0.68, 0), green);
    for (let x = -0.9; x <= 0.91; x += 0.36) put('paint', box(0.07, 0.86, 0.06), place(x, 0.66, 0.52), dark);
    put('paint', box(2.2, 0.09, 1.1), place(0, 1.14, 0), dark);
    put('paint', box(2.2, 0.08, 1.08), place(0, 0.22, 0), dark);
    for (const side of [-1, 1]) {
      // Deux couvercles en pente et un bras de levage par côté.
      put('paint', box(1.06, 0.05, 1.12), place(side * 0.54, 1.25, 0, 0.12), RUBBER);
      put('paint', box(0.34, 0.03, 0.05), place(side * 0.54, 1.24, 0.5, 0.12), METAL);
      put('paint', box(0.1, 0.14, 0.7), place(side * 1.1, 0.82, 0), dark);
      for (const z of [-0.36, 0.36]) {
        put('paint', cylinder(0.09, 0.06, 14), place(side * 0.88, 0.09, z, 0, 0, Math.PI / 2), RUBBER);
        put('paint', box(0.1, 0.1, 0.1), place(side * 0.88, 0.17, z), METAL);
      }
    }
  },
};

const pallets = {
  size: [1.2, 0.75, 0.9],
  build(put) {
    for (let level = 0; level < 5; level++) {
      const y = level * 0.145;
      const turn = [0, 0.03, -0.04, 0.02, 0.06][level];
      const at = (px, py, pz) => place(0, y, 0, 0, turn).multiply(place(px, py, pz));
      const tint = new THREE.Color(WOOD).multiplyScalar(0.8 + ((level * 3) % 5) * 0.06);
      for (const z of [-0.36, 0, 0.36]) {
        for (const x of [-0.5, 0, 0.5]) put('paint', box(0.13, 0.08, 0.1), at(x, 0.055, z), tint);
        put('paint', box(1.14, 0.018, 0.1), at(0, 0.009, z), tint);
      }
      for (let i = 0; i < 6; i++) put('paint', box(0.13, 0.022, 0.84), at(-0.505 + i * 0.202, 0.112, 0), tint);
    }
  },
};

const boxes = {
  size: [0.8, 1.1, 0.8],
  build(put) {
    const carton = (w, h, d, x, y, z, turn, shade) => {
      const at = (px, py, pz) => place(x, y, z, 0, turn).multiply(place(px, py, pz));
      put('stone', box(w, h, d), at(0, h / 2, 0), new THREE.Color(CARDBOARD).multiplyScalar(shade));
      // Ruban adhésif sur le dessus et le devant.
      put('paint', box(0.055, 0.004, d + 0.004), at(0, h, 0), 0xc9b083);
      put('paint', box(0.055, 0.12, 0.004), at(0, h - 0.06, d / 2 + 0.001), 0xc9b083);
    };
    carton(0.72, 0.46, 0.6, 0, 0, -0.06, 0.05, 1);
    carton(0.5, 0.36, 0.46, -0.06, 0.46, -0.08, -0.18, 0.9);
    carton(0.34, 0.24, 0.3, 0.02, 0.82, -0.06, 0.4, 1.08);
  },
};

const crates = {
  size: [0.62, 0.95, 0.46],
  build(put) {
    [0xb0503e, 0x3f6a8a, 0xb0503e].forEach((color, level) => {
      const at = (px, py, pz) => place(0, level * 0.31, 0, 0, [0.02, -0.05, 0.07][level]).multiply(place(px, py, pz));
      put('paint', box(0.56, 0.02, 0.38), at(0, 0.02, 0), color);
      for (const y of [0.05, 0.15, 0.26]) {
        for (const s of [-1, 1]) {
          put('paint', box(0.58, 0.06, 0.018), at(0, y, s * 0.19), color);
          put('paint', box(0.018, 0.06, 0.38), at(s * 0.28, y, 0), color);
        }
      }
      for (const x of [-1, 1]) for (const z of [-1, 1]) put('paint', box(0.045, 0.29, 0.045), at(x * 0.27, 0.15, z * 0.18), color);
    });
  },
};

const tyres = {
  size: [0.72, 0.6, 0.72],
  build(put) {
    [[0, 0], [0.03, -0.02], [-0.02, 0.03]].forEach(([x, z], level) => {
      const y = 0.1 + level * 0.195;
      put('paint', new THREE.TorusGeometry(0.25, 0.1, 10, 26).rotateX(Math.PI / 2), place(x, y, z), RUBBER);
      for (let i = 0; i < 20; i++) {
        put('paint', box(0.02, 0.12, 0.035), place(x, y, z, 0, (i / 20) * Math.PI * 2).multiply(place(0.345, 0, 0)), 0x1c1d1f);
      }
    });
  },
};

const drum = {
  size: [0.6, 0.9, 0.6],
  build(put) {
    const blue = 0x35566e;
    put('paint', cylinder(0.28, 0.88, 24), place(0, 0.44, 0), blue);
    for (const y of [0.02, 0.3, 0.58, 0.87]) put('paint', new THREE.TorusGeometry(0.283, 0.013, 6, 24).rotateX(Math.PI / 2), place(0, y, 0), 0x2a4558);
    put('paint', cylinder(0.035, 0.03, 10), place(0.15, 0.89, 0.05), METAL);
  },
};

export const PROP_MODELS = { dumpster, pallets, boxes, crates, tyres, drum };
