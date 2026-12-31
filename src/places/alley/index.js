import * as THREE from 'three';
import { createMaterials } from './materials.js';
import { BOUNDS, START, ZONES, groundHeight } from './plan.js';
import { alleyShape, buildScenery } from './scene.js';

/** La ruelle derrière le restaurant Chez Lulu : un couloir entre des immeubles et une cour de livraison. */
export const alleyPlace = {
  id: 'ruelle',
  name: 'La ruelle',
  start: START,
  bounds: BOUNDS,
  wasteZones: ZONES,
  // Ils sortent par la porte au fond de la cour.
  walks: [
    [[3, -7.2], [3, -2.5], [5, 3.2], [-8, 3.2]],
    [[3, -7.2], [3, -2], [6, 4.2], [12, 4.2]],
  ],
  groundHeight,
  shape: alleyShape,
  build(scene, { anisotropy, materials }) {
    const scenery = buildScenery();
    const own = createMaterials(materials, anisotropy);
    for (const name of scenery.materials) {
      const mesh = new THREE.Mesh(scenery.merge(name), own[name]);
      mesh.castShadow = mesh.receiveShadow = name !== 'glow';
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
    }
    const { targets, colliders } = alleyShape();
    return { meshes: targets.map((geometry) => new THREE.Mesh(geometry)), colliders };
  },
};
