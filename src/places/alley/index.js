import * as THREE from 'three';
import { createMaterials } from './materials.js';
import { START, ZONES, groundHeight } from './plan.js';
import { buildAlley } from './scene.js';

/** La ruelle derrière le restaurant : tout ce que le jeu doit savoir d'un lieu, sans l'ajouter à la scène. */
export function createAlley(anisotropy) {
  const { builder, colliders, targets } = buildAlley();
  const materials = createMaterials(anisotropy);
  const group = new THREE.Group();
  for (const name of builder.materials) {
    const mesh = new THREE.Mesh(builder.merge(name), materials[name]);
    mesh.castShadow = mesh.receiveShadow = name !== 'glow';
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }
  return { group, meshes: targets.map((geometry) => new THREE.Mesh(geometry)), colliders, zones: ZONES, start: START, groundHeight };
}
