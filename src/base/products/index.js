import { createRandom } from '../../random.js';
import { Kit } from '../kit.js';
import { bag } from './bag.js';
import { carton } from './carton.js';
import { broom, mop } from './handTools.js';
import { washer } from './washer.js';

/**
 * Modèle exposé de chaque upgrade, par id du catalogue. Sans modèle, un upgrade s'affiche comme un carton.
 * build(materials, random) : groupe posé au sol, face vers +Z, de 50 cm de large environ.
 * widen, grow : part de largeur et de hauteur gagnée à chaque niveau.
 */
const MODELS = { washer, broom, mop, bag };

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
    const { build, widen, grow } = MODELS[id] ?? carton;
    if (!this.#models.has(id)) this.#models.set(id, flatten(build(this.materials, createRandom(33))));
    const product = this.#models.get(id).clone();
    const width = 1 + widen * level;
    product.scale.set(width, 1 + grow * level, grow > 0.1 ? 1 + grow * level : width);
    return product;
  }
}
