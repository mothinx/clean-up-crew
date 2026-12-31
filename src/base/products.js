import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRandom } from '../random.js';
import { broom } from '../tools/broom.js';
import { mop } from '../tools/mop.js';
import { YELLOW, tube, turned } from '../tools/parts.js';
import { Kit } from './kit.js';

// Le matériel exposé dans le magasin et rangé dans le van. Un modèle par upgrade, qui grandit avec le niveau.
// Un upgrade sans modèle s'affiche comme un carton : le catalogue peut s'agrandir sans toucher à ce fichier.

/** Balai et serpillière : le vrai outil, debout, avec un manche raccourci. */
const upright = (tool) => (materials, random) => {
  const { group, handle, fibers, root } = tool.build(materials, random);
  fibers.position.y = root;
  handle.scale.y = 0.48;
  return group;
};

/** Nettoyeur haute pression : la machine à roulettes et sa lance. */
function washerMachine(materials) {
  const kit = new Kit();
  const soft = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r);
  const BLACK = 0x24272b;
  kit.add('plastic', soft(0.34, 0.4, 0.3, 0.06), { at: [0, 0.36, 0], color: YELLOW });
  kit.add('rubber', soft(0.37, 0.12, 0.34, 0.04), { at: [0, 0.14, 0], color: BLACK });
  kit.add('rubber', soft(0.24, 0.17, 0.02, 0.01), { at: [0, 0.42, 0.147], color: BLACK });
  for (let i = 0; i < 5; i++) kit.add('plastic', soft(0.19, 0.012, 0.012, 0.004), { at: [0, 0.36 + i * 0.03, 0.16], color: 0x4a4f54 });
  for (const side of [-1, 1]) {
    kit.add('rubber', turned([[-0.028, 0], [-0.028, 0.1], [-0.018, 0.112], [0.018, 0.112], [0.028, 0.1], [0.028, 0]], 24), {
      at: [side * 0.205, 0.112, -0.05], turn: [0, 0, Math.PI / 2], color: BLACK,
    });
    kit.add('metal', new THREE.CylinderGeometry(0.045, 0.045, 0.062, 16), { at: [side * 0.205, 0.112, -0.05], turn: [0, 0, Math.PI / 2], color: 0xb9bec1 });
  }
  kit.add('metal', tube([[-0.13, 0.45, -0.15], [-0.13, 0.86, -0.17], [-0.1, 0.92, -0.17], [0.1, 0.92, -0.17], [0.13, 0.86, -0.17], [0.13, 0.45, -0.15]], 0.012, 40, 8), { color: 0xaab0b4 });
  // Flexible enroulé, manomètre.
  for (let i = 0; i < 4; i++) {
    kit.add('rubber', new THREE.TorusGeometry(0.13 - (i % 2) * 0.012, 0.013, 8, 28), { at: [0, 0.72, -0.13 + i * 0.024], color: 0x1c1f22 });
  }
  kit.add('metal', new THREE.CylinderGeometry(0.035, 0.035, 0.02, 20), { at: [0.09, 0.565, 0.08], turn: [0.5, 0, 0], color: 0xe8eaea });
  // Lance accrochée sur le côté, buse en haut, et son flexible.
  kit.add('metal', turned([[0.42, 0.009], [0.98, 0.009]], 12), { at: [0.2, 0, 0.05], color: 0xc3c8cc });
  kit.add('rubber', turned([[0.3, 0.012], [0.31, 0.022], [0.55, 0.02], [0.56, 0.01]], 16), { at: [0.2, 0, 0.05], color: BLACK });
  kit.add('plastic', turned([[0.96, 0.01], [0.965, 0.018], [1.03, 0.02], [1.04, 0.008]], 16), { at: [0.2, 0, 0.05], color: YELLOW });
  kit.add('rubber', soft(0.035, 0.16, 0.045, 0.012), { at: [0.2, 0.31, 0.1], turn: [0.9, 0, 0], color: BLACK });
  kit.add('rubber', tube([[0.2, 0.3, 0.05], [0.22, 0.2, 0.1], [0.2, 0.13, 0.2], [0.08, 0.16, 0.21], [0.05, 0.24, 0.16]], 0.011, 30, 8), { color: BLACK });
  return kit.build(materials);
}

/** Grand sac de ramassage en toile, ouvert, avec ses poignées. */
function bag(materials) {
  const kit = new Kit();
  const GREEN = 0x3f7a55;
  const body = turned([[0.005, 0], [0.005, 0.17], [0.03, 0.2], [0.2, 0.215], [0.4, 0.225], [0.52, 0.235], [0.535, 0.24], [0.54, 0.23], [0.5, 0.222], [0.12, 0.2], [0.1, 0]], 48);
  const { position } = body.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const angle = Math.atan2(z, x);
    const fold = 1 + (0.02 * Math.sin(angle * 5 + y * 7) + 0.014 * Math.sin(angle * 11 - y * 12)) * Math.min(1, y * 6);
    position.setXYZ(i, x * fold, y + 0.012 * Math.sin(angle * 3) * (y / 0.5), z * fold);
  }
  body.computeVertexNormals();
  kit.add('fabric', body, { color: GREEN, shade: (x, y, z) => (Math.hypot(x, z) < 0.19 && y > 0.02 ? 0.45 : 0.75 + 0.35 * Math.min(1, y * 2)) });
  for (const side of [-1, 1]) {
    kit.add('fabric', tube([[-0.09, 0.42, side * 0.23], [-0.085, 0.58, side * 0.235], [0, 0.68, side * 0.2], [0.085, 0.58, side * 0.235], [0.09, 0.42, side * 0.23]], 0.012, 24, 6), { color: 0x1f2326 });
  }
  kit.add('fabric', new THREE.TorusGeometry(0.234, 0.009, 6, 48), { at: [0, 0.53, 0], turn: [Math.PI / 2, 0, 0], color: 0x1f2326 });
  return kit.build(materials);
}

function cardboardBox(materials) {
  return new Kit()
    .add('matte', new RoundedBoxGeometry(0.42, 0.36, 0.34, 2, 0.008), { at: [0, 0.18, 0], color: 0xb58a5a })
    .add('matte', new THREE.BoxGeometry(0.06, 0.364, 0.344), { at: [0, 0.18, 0], color: 0xd9c9a3 })
    .build(materials);
}

const MODELS = {
  washer: { build: washerMachine, widen: 0.17, grow: 0.17 },
  broom: { build: upright(broom), widen: 0.18, grow: 0.03 },
  mop: { build: upright(mop), widen: 0.18, grow: 0.03 },
  bag: { build: bag, widen: 0.16, grow: 0.16 },
};
const FALLBACK = { build: cardboardBox, widen: 0.12, grow: 0.12 };

/** Réunit les pièces d'une même matière, pour un seul draw call par matière. */
function flatten(group) {
  group.updateMatrixWorld(true);
  const kit = new Kit();
  const materials = {};
  group.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const { geometry, material } = mesh;
    materials[material.uuid] = material;
    const copy = geometry.clone().applyMatrix4(mesh.matrixWorld);
    kit.add(material.uuid, copy, { keepColor: 'color' in geometry.attributes });
  });
  return kit.build(materials);
}

/** Modèles du matériel. Les copies partagent leurs formes : on peut en exposer beaucoup. */
export class Products {
  #models = new Map();

  constructor(materials) {
    this.materials = materials;
  }

  /** Une copie du matériel `id` au niveau donné. 0 : le matériel de départ. */
  create(id, level) {
    const { build, widen, grow } = MODELS[id] ?? FALLBACK;
    if (!this.#models.has(id)) this.#models.set(id, flatten(build(this.materials, createRandom(33))));
    const product = this.#models.get(id).clone();
    const width = 1 + widen * level;
    product.scale.set(width, 1 + grow * level, grow > 0.1 ? 1 + grow * level : width);
    return product;
  }
}
