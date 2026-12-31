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
  // Chacun sort de sa maison, sur le trottoir. La rue se traverse au passage piéton.
  walks: [
    [[-14, 8.8], [-14, 5.25], [-3, 5.25]],
    [[0, -8.8], [0, -5.25], [-12, -5.25]],
    [[14, -8.8], [14, -5.25], [7.8, -5.25], [7.8, 5.25], [17, 5.25]],
    [[0, 8.8], [0, 5.25], [6.3, 5.25], [6.3, -5.25], [-4, -5.25]],
    [[-14, -8.8], [-14, -5.25], [-21, -5.25]],
    [[14, 8.8], [14, 5.25], [22, 5.25]],
  ],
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
