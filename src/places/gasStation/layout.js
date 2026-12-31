// Plan de la station-service, en mètres. Sans affichage, pour servir aussi aux contrats et aux tests.
// Au nord (z négatif) la boutique et le lavage, au centre l'auvent et ses pompes, au sud la route.
export const HALF_LENGTH = 20;
export const HALF_WIDTH = 15;

/** Côté sud de la piste : le trottoir, puis la route jusqu'au mur. */
export const SIDEWALK = { from: 6, to: 8, height: 0.1 };
/** Morceaux du trottoir, de `from` à `to` en X. Entre deux morceaux, les voitures entrent. */
export const SIDEWALK_PARTS = [{ from: -20, to: -14 }, { from: -8, to: 5 }, { from: 11, to: 20 }];

export const SHOP = { minX: -13, maxX: 3, minZ: -15, maxZ: -9, height: 3.6 };
export const CANOPY = { x: -4, z: 0, width: 15, depth: 9.4, bottom: 4.6, top: 5.4 };
export const ISLAND = { width: 9, depth: 1.3, height: 0.15 };
/** Chaque îlot est centré en (x, z). Ses pompes et ses poteaux sont placés par rapport à son centre. */
export const ISLANDS = [{ x: -4, z: -2.4 }, { x: -4, z: 2.4 }];
export const PUMPS = [-2.3, 2.3];
export const COLUMNS = [-4, 4];
/** Lavage auto : un tunnel ouvert au sud, où le joueur peut entrer. */
export const WASH = { minX: 9, maxX: 16, minZ: -15, maxZ: -5, height: 4, wall: 0.25, opening: 3.2 };

export const TOTEM = { x: 15.5, z: 7 };
export const CAR = { x: -17, z: -8.2 };

/** Mobilier isolé : [modèle, x, z]. Les modèles sont dans props.js. */
export const PROPS = [
  ['gasCage', -10.4, -8.6],
  ['freezer', -1.7, -8.6],
  ['tyres', -18.9, -14],
  ['tyres', -17.7, -14.2],
  ['drum', -15.6, -14.3],
  ['drum', -14.8, -14.4],
  ['airPost', 18, -3.4],
  ['planter', -1.5, 7],
  ['cone', 8.4, -4.5],
  ['cone', 16.6, -4.4],
  ['bucket', -4, -2.4],
  ['bucket', -4, 2.4],
];

const inIsland = (x, z) => ISLANDS.some((island) =>
  Math.abs(x - island.x) < ISLAND.width / 2 && Math.abs(z - island.z) < ISLAND.depth / 2);
const onSidewalk = (x, z) => z > SIDEWALK.from && z < SIDEWALK.to && SIDEWALK_PARTS.some(({ from, to }) => x > from && x < to);

/** Hauteur du sol à une position donnée. */
export function groundHeight(x, z) {
  if (inIsland(x, z)) return ISLAND.height;
  return onSidewalk(x, z) ? SIDEWALK.height : 0;
}
