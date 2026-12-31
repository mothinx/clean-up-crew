import { HOUSE, HOUSES, createHouses } from './houses.js';
import { createDaylight, createStreet } from './street.js';

// Plan du quartier, en mètres. La rue suit l'axe X, les maisons sont de chaque côté.
export const HALF_LENGTH = 24;
export const HALF_WIDTH = 19;
const ROAD = 4;
const SIDEWALK = 6.5;

export { HOUSE };

/** Ce que la rue (street.js) doit savoir du plan. */
export const STREET_LAYOUT = {
  halfLength: HALF_LENGTH, halfWidth: HALF_WIDTH, road: ROAD, sidewalk: SIDEWALK, houses: HOUSES, house: HOUSE,
};

/** Hauteur du sol à une position donnée (route, trottoir ou herbe). */
export function groundHeight(z) {
  const distance = Math.abs(z);
  if (distance < ROAD) return 0;
  return distance < SIDEWALK ? 0.1 : 0.05;
}

export function createWorld(scene, anisotropy) {
  const houses = createHouses(scene, anisotropy);
  const street = createStreet(scene, STREET_LAYOUT, anisotropy);
  createDaylight(scene);

  // `meshes` : les surfaces que les outils peuvent viser. `materials` : à partager avec les autres lieux.
  return {
    meshes: [houses.target, ...street.meshes],
    start: { x: -21, z: 0, yaw: -Math.PI / 2 },
    colliders: [...houses.colliders, ...street.colliders],
    materials: { houses: houses.materials, street: street.materials },
  };
}
