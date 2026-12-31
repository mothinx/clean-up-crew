// Plan de la base, en mètres. Même repère que le quartier : la rue suit l'axe X.
// Ce fichier ne crée rien en 3D, pour servir aussi aux tests.
import { HOUSE, STREET_LAYOUT } from '../world.js';

/** Van garé le long du trottoir du magasin, l'avant vers -X : sa porte latérale donne sur le magasin. */
export const VAN = { x: -0.6, z: -2.8, length: 5.9, width: 2 };

/** Magasin : `front` est le Z de la vitrine. Le reste du bâtiment est derrière, vers -Z. */
export const SHOP = {
  x: 0, front: -8, width: 8.4, depth: 7, height: 3.9, ceiling: 3.1, wall: 0.2, floor: 0.1, door: { width: 1.7, height: 2.35 },
};

/** Rayons, dans l'ordre du catalogue. `angle` : direction vers laquelle ils s'ouvrent (0 = vers la rue). */
export const SECTION = { width: 2.6, depth: 0.62, height: 2.75 };
const BACK = SHOP.front - SHOP.depth + SHOP.wall;
const SIDE = SHOP.width / 2 - SHOP.wall;
export const SECTIONS = [
  { x: -1.4, z: BACK, angle: 0 },
  { x: 1.4, z: BACK, angle: 0 },
  { x: -SIDE, z: BACK + 2.35, angle: Math.PI / 2 },
  { x: SIDE, z: BACK + 2.35, angle: -Math.PI / 2 },
  { x: -SIDE, z: BACK + 5, angle: Math.PI / 2 },
];
export const COUNTER = { x: 3.05, z: SHOP.front - 1.55, width: 0.65, depth: 1.7, height: 1 };

const HOUSES = [
  { x: -9.4, side: -1, height: 5.8, wall: 'plaster', tint: 0xf2eadb, roof: 0x6f747c, door: 0x2f4258, shutters: 0x5f7480 },
  { x: 9.4, side: -1, height: 4, wall: 'greyBrick', roof: 0xa9705a, door: 0x5a2e2a, quoins: true },
  { x: -9.4, side: 1, height: 4, wall: 'brick', roof: 0x7d6a5f, door: 0x33383d },
  { x: 0.6, side: 1, height: 5.8, wall: 'greyBrick', roof: 0x6f747c, door: 0x6a4a2e, antenna: true },
  { x: 10, side: 1, height: 4, wall: 'plaster', tint: 0xdde0dc, roof: 0xa9705a, door: 0x3f5a50, shutters: 0x5c7466 },
];

/** La rue de la base, construite par street.js comme celle du quartier. */
export const BASE_STREET = {
  ...STREET_LAYOUT,
  halfLength: 15,
  halfWidth: 17,
  houses: HOUSES,
  house: HOUSE,
  lamps: [[-6.2, -1], [5, -1], [-1, 1]],
  bins: [[4.9, -6.1], [-6, 6.1]],
  trees: [[-4.4, 14.5], [5.3, 14.5]],
  drains: [[-11.8, 0.9], [4, 1.9]],
  // Parvis dallé devant le magasin et sol du magasin : rien n'y pousse.
  paved: [{ minX: -SHOP.width / 2 - 0.1, maxX: SHOP.width / 2 + 0.1, minZ: SHOP.front - SHOP.depth - 0.1, maxZ: -6 }],
};

/** Point de départ : sur le trottoir, le van à gauche et le magasin à droite. */
export const START = { x: 5.6, z: -5.5, yaw: Math.PI / 2 };

const around = (x, z, width, depth) => ({ minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 });

/** Centre d'un rayon, au sol. */
export function sectionCenter({ x, z, angle }, out = SECTION.depth / 2) {
  return { x: x + Math.sin(angle) * out, z: z + Math.cos(angle) * out };
}

/** Obstacles de la base, en plus de ceux de la rue. `sections` : nombre de rayons occupés. */
export function baseColliders(sections) {
  const { x, front, width, depth, wall, door } = SHOP;
  const middle = front - depth / 2;
  const panel = (width - door.width) / 2;
  const boxes = [
    around(VAN.x, VAN.z, VAN.length, VAN.width),
    around(x, front - depth + wall / 2, width, wall),
    around(COUNTER.x, COUNTER.z, COUNTER.width, COUNTER.depth),
  ];
  for (const side of [-1, 1]) {
    boxes.push(around(x + side * (width / 2 - wall / 2), middle, wall, depth));
    boxes.push(around(x + side * (door.width / 2 + panel / 2), front - wall / 2, panel, wall));
  }
  for (const section of SECTIONS.slice(0, sections)) {
    const { x: cx, z: cz } = sectionCenter(section);
    const turned = section.angle !== 0;
    boxes.push(around(cx, cz, turned ? SECTION.depth : SECTION.width, turned ? SECTION.width : SECTION.depth));
  }
  return boxes;
}

/** Vrai si ce point du sol est dans le magasin : on n'achète pas à travers la vitrine. */
export const inShop = ({ x, z }) =>
  Math.abs(x - SHOP.x) < SHOP.width / 2 && z < SHOP.front && z > SHOP.front - SHOP.depth;
