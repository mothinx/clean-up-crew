import * as THREE from 'three';
import { HOUSE, HOUSES } from '../houses.js';
import { buildStreet } from '../street.js';
import { ZONES } from '../wasteZones.js';
import { HALF_LENGTH, HALF_WIDTH, STREET_LAYOUT, createWorld, groundHeight } from '../world.js';

/** Le quartier : la rue et ses six maisons. Ses matières servent aussi aux autres lieux. */
export const neighbourhood = {
  id: 'quartier',
  name: 'Le quartier',
  start: { x: -21, z: 0, yaw: -Math.PI / 2 },
  bounds: { halfLength: HALF_LENGTH, halfWidth: HALF_WIDTH },
  wasteZones: ZONES,
  groundHeight: (x, z) => groundHeight(z),
  shape() {
    const { targets, colliders } = buildStreet(STREET_LAYOUT);
    const { width, depth } = HOUSE;
    for (const { x, side, height } of HOUSES) {
      const z = side * HOUSE.z;
      targets.push(new THREE.BoxGeometry(width, height, depth).translate(x, height / 2, z));
      colliders.push({ minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 });
    }
    return { targets, colliders };
  },
  build: (scene, { anisotropy }) => createWorld(scene, anisotropy),
};
