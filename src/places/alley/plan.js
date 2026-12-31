// Plan de la ruelle, en mètres, sans affichage. Un couloir parallèle à l'axe X, dont le milieu est en z = AXIS, et au
// nord la cour de livraison du restaurant. L'ensemble est centré sur (0, 0). Le joueur arrive par le portail, à l'ouest.
export const WEST = -16;
export const EAST = 16;
export const SOUTH = 6.4;
export const NORTH = 0.8;
export const AXIS = (NORTH + SOUTH) / 2;
export const YARD = { west: 1, east: 9, north: -6.4 };

export const BOUNDS = { halfLength: EAST, halfWidth: SOUTH };

/** Le sol est plat partout. */
export const groundHeight = () => 0;

export const START = { x: -14.8, z: AXIS, yaw: -Math.PI / 2 };

// Même format que les zones du quartier : milieu du dos contre un mur, `angle` vers l'ouverture (0 = +Z).
export const ZONES = [
  { x: 6.8, z: YARD.north, angle: 0 },
  { x: EAST, z: AXIS, angle: -Math.PI / 2 },
];

// Direction vers laquelle une façade est tournée. `along` : sens de la coordonnée le long du mur, vu de face.
export const FACING = {
  south: { angle: 0, along: 1 },
  north: { angle: Math.PI, along: -1 },
  east: { angle: Math.PI / 2, along: -1 },
  west: { angle: -Math.PI / 2, along: 1 },
};

const GROUND_FLOOR = 1.95;
const FIRST = 4.4;
const SECOND = 7.2;
const row = (y, ...positions) => positions.map((at) => ({ at, y }));

/**
 * Façades. `line` : position du mur ; `from`, `to` : ses bouts, en x ou en z selon son orientation.
 * `windows`, `doors`, `pipes`, `coolers` : placés le long du mur par la même coordonnée que `from` et `to`.
 * `corner` : bout ('from' ou 'to') où une autre façade tourne à angle droit.
 * Garder le mur nu là où un contrat pose une tache : test/alley.test.js le vérifie.
 */
export const FACADES = {
  // Côté nord du couloir, d'ouest en est.
  garage: {
    facing: 'south', line: NORTH, from: WEST, to: -6, height: 7.6, wall: 'greyBrick',
    windows: row(FIRST, -14, -11, -8), doors: [{ at: -7.4, color: 0x4a5a52 }], pipes: [-15.7], coolers: [{ at: -12.5, y: 3.3 }],
  },
  workshop: {
    facing: 'south', line: NORTH, from: -6, to: YARD.west, height: 9.4, corner: 'to', wall: 'brick',
    windows: [...row(FIRST, -4.2, -0.8), ...row(SECOND, -4.2, -0.8)], pipes: [-5.7], balconies: [{ at: -2.5, floors: [3.35, 6.15], width: 5.6 }],
  },
  bakery: {
    facing: 'south', line: NORTH, from: YARD.east, to: EAST, height: 7.4, corner: 'from', wall: 'plaster', tint: 0xd9cdb6,
    windows: row(FIRST, 11, 14), doors: [{ at: 10.6, color: 0x6b3f35 }], pipes: [15.7], coolers: [{ at: 12.5, y: 4.3 }],
  },
  // Autour de la cour.
  yardWest: {
    facing: 'east', line: YARD.west, from: YARD.north, to: NORTH, height: 9.4, corner: 'to', wall: 'brick',
    windows: [...row(FIRST, -4.4, -1.4), ...row(SECOND, -4.4, -1.4)], pipes: [-3.5], coolers: [{ at: -2.9, y: 3.4 }],
  },
  restaurant: {
    facing: 'south', line: YARD.north, from: YARD.west, to: YARD.east, height: 6.6, wall: 'plaster', tint: 0xc98f74,
    windows: row(FIRST, 3, 7), doors: [{ at: 3, color: 0x2f5d57, awning: 0xb5473a, sign: true }], pipes: [4.7], coolers: [{ at: 5, y: 4.4 }],
  },
  yardEast: {
    facing: 'west', line: YARD.east, from: YARD.north, to: NORTH, height: 7.4, corner: 'to', wall: 'plaster', tint: 0xd9cdb6,
    windows: row(FIRST, -4.4, -1.4), pipes: [0.2],
  },
  // Côté sud du couloir, d'ouest en est.
  flats: {
    facing: 'north', line: SOUTH, from: WEST, to: -5, height: 9, wall: 'brick',
    windows: [...row(GROUND_FLOOR, -10), ...row(FIRST, -14, -10.5, -7), ...row(SECOND, -14, -10.5, -7)], bars: true,
    pipes: [-11.5], balconies: [{ at: -8.7, floors: [3.35, 6.15], width: 5.4 }],
  },
  shop: {
    facing: 'north', line: SOUTH, from: -5, to: 6, height: 6.4, wall: 'plaster', tint: 0xaebcb8,
    windows: row(FIRST, -3, 0.5, 4), doors: [{ at: -3.6, color: 0x7b3b33 }], pipes: [5.7], coolers: [{ at: 2.3, y: 3.5 }],
  },
  depot: {
    facing: 'north', line: SOUTH, from: 6, to: EAST, height: 9.8, wall: 'greyBrick',
    windows: [...row(FIRST, 8, 11, 14), ...row(SECOND, 8, 11, 14)], doors: [{ at: 10.4, color: 0x3f4f63 }], pipes: [9.4],
    coolers: [{ at: 12.5, y: 3.4 }],
  },
};

// Volumes pleins : obstacles du joueur et surfaces visées par les outils. [minX, maxX, minZ, maxZ, hauteur]
export const BLOCKS = [
  [WEST, YARD.west, YARD.north - 2, NORTH, 9],
  [YARD.west, YARD.east, YARD.north - 2, YARD.north, 6.6],
  [YARD.east, EAST, YARD.north - 2, NORTH, 7.4],
  [WEST, EAST, SOUTH, SOUTH + 2, 9],
  [EAST, EAST + 0.4, NORTH, SOUTH, 3.4],
  [WEST - 0.4, WEST, NORTH, SOUTH, 2.8],
];

/** Objets posés au sol : [modèle de props.js, x, z, quarts de tour]. */
export const PROPS = [
  ['dumpster', -10.6, 1.5, 0],
  ['pallets', 3.4, 5.8, 0],
  ['boxes', 1.5, -5.8, 0],
  ['crates', 4.55, -6, 0],
  ['tyres', 8.55, -4, 0],
  ['drum', 8.6, -0.3, 0],
  ['crates', -4.9, 6.05, 2],
  ['boxes', 15.4, 1.25, 1],
];

// Fils tendus d'un mur à l'autre, au-dessus du couloir : linge ou guirlande.
export const LINES = [
  { x: -12.4, y: 5.6, kind: 'laundry' },
  { x: 2.4, y: 5.3, kind: 'laundry' },
  { x: -4.7, y: 3.9, kind: 'bulbs' },
  { x: 0.4, y: 3.9, kind: 'bulbs' },
  { x: 7, y: 3.9, kind: 'bulbs' },
  { x: 12.2, y: 3.9, kind: 'bulbs' },
];
