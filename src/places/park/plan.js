// Plan du parc, en mètres. L'entrée est à l'ouest (-X), la fontaine au centre et la maison du gardien à l'est.
// Ce fichier ne crée aucune texture, pour servir aussi aux tests.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FACING, floorOn, onWall } from '../placement.js';

export const BOUNDS = { halfLength: 26, halfWidth: 21 };
const GRASS = 0.05;
const PATH = 0.1;
/** Un peu au-dessus des allées qui la traversent, pour qu'elles ne scintillent pas à travers. */
const PLAZA_TOP = 0.106;

export const PLAZA = { x: 0, z: 0, radius: 7.4 };
export const FOUNTAIN = { x: 0, z: 0, radius: 2.5, height: 0.55 };
export const BANDSTAND = { x: -9.2, z: -8.2, radius: 3.3, column: 2.95, height: 2.9 };

const area = (x, z, width, depth) => ({ x, z, width, depth });

/** Allées de sable : la grande allée, sa traverse et la boucle qui fait le tour. */
export const PATHS = [
  area(-1.9, 0, 48.2, 3.6),
  area(0, 0, 3, 28),
  area(0, -14, 36.4, 2.4),
  area(0, 14, 36.4, 2.4),
  area(-17, 0, 2.4, 30.4),
  area(17, 0, 2.4, 30.4),
  area(-22, -15.4, 5.4, 1.4), // Devant les toilettes
  area(-19, -15.4, 3, 1.4),
];
export const PLAYGROUND = area(11, -8.9, 8, 7);
export const COURT = area(11, 8.3, 8, 5.8);

/** Pavillons de brique. `angle` : direction de la façade. Les trois autres murs restent nus, pour les taches. */
export const PAVILIONS = {
  keeper: { ...area(22.2, 0, 7, 4.4), height: 3.1, rise: 1.7, angle: FACING.west, wall: 'brick', roof: 0x6f747c, door: 0x2f4a3c, windows: [2.2] },
  toilets: { ...area(-22, -17.9, 5, 3.4), height: 2.7, rise: 1.2, angle: FACING.south, wall: 'plaster', tint: 0xe9e3d2, roof: 0x8a5b47, door: 0x3f5a50, windows: [] },
};

/** Mur isolé au fond du terrain de pétanque : les deux faces servent aux taches. */
export const TAG_WALL = { ...area(11, 12.1, 8, 0.3), height: 2.4 };
export const OBELISK = { ...area(0, -17.4, 1.9, 1.9), height: 1.5 };

export const LAMPS = [[-19, 1], [-10.5, -1], [10.5, 1], [15, -1]].map(([x, side]) => ({ x, z: side * 2.15, side }));
export const BINS = [[-13.4, 2.2], [3.2, -8.6], [15.4, 12.4], [-15.4, -12.4]];
export const TREES = [
  [-12.6, 6], [-5.4, 10.4], [-13.4, 11.2], [-3.6, -11.4], [-14.4, -4.4], [3, 11.4], [20.8, -4.8],
  [-22.4, 14.6], [-12, 18], [-2.4, 18.4], [12.6, 18.2], [22.4, 16.2], [22, -10.4], [13.6, -18], [7, -18.2], [-8.4, -18], [-22.6, -7.4],
];
/** Bancs : `angle` est la direction vers laquelle on regarde, assis. */
export const BENCHES = [
  { x: -15, z: -2.2, angle: FACING.south }, { x: -9, z: 2.2, angle: FACING.north }, { x: 12.6, z: -2.2, angle: FACING.south },
  { x: 2.6, z: 6.2, angle: FACING.north }, { x: -2.6, z: -6.2, angle: FACING.south },
  { x: 15.4, z: 7, angle: FACING.east }, { x: -18.7, z: 8, angle: FACING.east }, { x: 5, z: -15.7, angle: FACING.south },
];
export const PICNIC = [{ x: -9.4, z: 8.2 }, { x: -8.6, z: 11.3 }];
export const SWING = { x: 9.2, z: -11, width: 3.6, depth: 1.9 };
export const SLIDE = { x: 13.4, z: -8.6, width: 0.7, length: 4.2 };
export const SEESAW = { x: 9.6, z: -7, length: 2.8 };

export const WASTE_ZONES = [
  { x: -26, z: 6.5, angle: FACING.east },
  { x: 6, z: 21, angle: FACING.north },
  { x: 26, z: -15.5, angle: FACING.west },
];

export const START = { x: -23.6, z: 0, yaw: -Math.PI / 2 };

/** Promenades des habitants : elles partent de derrière un pavillon ou du kiosque. */
export const WALKS = [
  [[25.2, 0], [25.2, 5], [17, 5], [17, 14], [0, 14], [0, 9]],
  [[-25.3, -18.5], [-25.3, -15], [-17, -14], [-17, 0], [-9, 0]],
];

const within = ({ x, z, width, depth }, px, pz) => Math.abs(px - x) <= width / 2 && Math.abs(pz - z) <= depth / 2;
const inDisc = ({ x, z, radius }, px, pz) => Math.hypot(px - x, pz - z) <= radius;
/** Rayon intérieur d'un octogone : la partie sûrement couverte. */
export const OCTAGON_INNER = Math.cos(Math.PI / 8);

export function groundHeight(x, z) {
  if (inDisc(PLAZA, x, z)) return PLAZA_TOP;
  if (inDisc({ ...BANDSTAND, radius: BANDSTAND.radius * OCTAGON_INNER }, x, z)) return PATH;
  return [...PATHS, PLAYGROUND, COURT].some((rect) => within(rect, x, z)) ? PATH : GRASS;
}

/** Vrai si l'herbe peut pousser ici. */
export const isLawn = (x, z) => groundHeight(x, z) === GRASS
  && !inDisc(BANDSTAND, x, z) && !Object.values(PAVILIONS).concat(TAG_WALL, OBELISK).some((item) => within(footprint(item), x, z));

/** Emprise au sol d'un objet tourné d'un quart de tour ou non. */
export function footprint({ x, z, width, depth, angle = 0 }) {
  return Math.abs(Math.sin(angle)) > 0.5 ? area(x, z, depth, width) : area(x, z, width, depth);
}

const slab = ({ x, z, width, depth }, top = PATH) =>
  new THREE.BoxGeometry(width, 0.2, depth).translate(x, top - 0.1, z);
const disc = ({ x, z, radius }, top, sides) =>
  new THREE.CylinderGeometry(radius, radius, 0.2, sides, 1, false, Math.PI / sides).translate(x, top - 0.1, z);

/** Sols, un par matière. Ils servent au décor et à la visée. */
export function buildGround() {
  const { halfLength, halfWidth } = BOUNDS;
  return {
    grass: slab(area(0, 0, halfLength * 2, halfWidth * 2), GRASS),
    gravel: mergeGeometries([...PATHS, COURT].map((rect) => slab(rect))),
    sand: slab(PLAYGROUND),
    paving: mergeGeometries([disc(PLAZA, PLAZA_TOP, 64), disc(BANDSTAND, PATH, 8)]),
  };
}

export function buildShape() {
  const colliders = [];
  const solids = [];
  const block = ({ x, z, width, depth }) =>
    colliders.push({ minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 });
  const solid = ({ x, z, width, depth }, height, bottom = 0) =>
    solids.push(new THREE.BoxGeometry(width, height, depth).translate(x, bottom + height / 2, z));
  const post = (x, z, radius, height) =>
    solids.push(new THREE.CylinderGeometry(radius, radius, height, 6).translate(x, height / 2, z));
  /** Obstacle et cible de la même taille. */
  const both = (rect, height) => {
    block(rect);
    solid(rect, height);
  };

  const { halfLength: L, halfWidth: W } = BOUNDS;
  for (const side of [-1, 1]) {
    both(area(side * (L + 0.4), 0, 0.8, W * 2 + 1.6), 2.4);
    both(area(0, side * (W + 0.4), L * 2, 0.8), 2.4);
  }
  for (const pavilion of Object.values(PAVILIONS)) both(footprint(pavilion), pavilion.height);
  both(TAG_WALL, TAG_WALL.height);
  both(OBELISK, OBELISK.height);
  solid({ ...OBELISK, width: 0.8, depth: 0.8 }, 3.6, OBELISK.height);

  // Fontaine octogonale : deux rectangles croisés l'approchent sans gêner la marche dans les angles.
  const { radius } = FOUNTAIN;
  block({ ...FOUNTAIN, width: radius * 1.9, depth: radius * 1.1 });
  block({ ...FOUNTAIN, width: radius * 1.1, depth: radius * 1.9 });
  block({ ...FOUNTAIN, width: radius * 1.5, depth: radius * 1.5 });
  solids.push(new THREE.CylinderGeometry(radius, radius, FOUNTAIN.height, 8, 1, false, Math.PI / 8).translate(0, FOUNTAIN.height / 2, 0));
  post(0, 0, 0.35, 1.9);

  for (const [x, z] of bandstandColumns()) {
    block(area(x, z, 0.24, 0.24));
    post(x, z, 0.09, BANDSTAND.height);
  }
  for (const { x, z } of LAMPS) {
    block(area(x, z, 0.2, 0.2));
    post(x, z, 0.09, 4.6);
  }
  for (const [x, z] of BINS) {
    block(area(x, z, 0.6, 0.6));
    post(x, z, 0.3, 1.02);
  }
  for (const [x, z] of TREES) {
    block(area(x, z, 0.4, 0.4));
    post(x, z, 0.14, 3.6);
  }
  for (const bench of BENCHES) both(footprint({ ...bench, width: 1.8, depth: 0.6 }), 0.5);
  for (const { x, z } of PICNIC) both(area(x, z, 1.8, 1.6), 0.8);
  for (const side of [-1, 1]) {
    block(area(SWING.x + side * (SWING.width / 2), SWING.z, 0.14, SWING.depth));
    post(SWING.x + side * (SWING.width / 2), SWING.z, 0.07, 2.2);
  }
  both(area(SWING.x, SWING.z, SWING.width, 0.4), 0.6);
  both(area(SLIDE.x, SLIDE.z, SLIDE.width + 0.1, SLIDE.length), 1);
  both(area(SEESAW.x, SEESAW.z, SEESAW.length, 0.35), 0.6);

  return { targets: [...Object.values(buildGround()), mergeGeometries(solids)], colliders };
}

export function bandstandColumns() {
  return Array.from({ length: 8 }, (_, i) => {
    const angle = Math.PI / 8 + (i * Math.PI) / 4;
    return [BANDSTAND.x + Math.sin(angle) * BANDSTAND.column, BANDSTAND.z + Math.cos(angle) * BANDSTAND.column];
  });
}

// Pour décrire les taches d'un contrat dans le parc.

export const floor = floorOn(groundHeight);

/** Mur d'un pavillon. `wall` : direction du mur. `along` : décalage depuis son milieu, vers +X ou +Z. */
export function onPavilion(type, name, wall, along, y, size, tag) {
  return onSide(type, footprint(PAVILIONS[name]), wall, along, y, size, tag);
}

/** Mur du terrain de pétanque, face 'north' (vers le terrain) ou 'south'. */
export const onTagWall = (type, wall, along, y, size, tag) => onSide(type, TAG_WALL, wall, along, y, size, tag);

/** Socle de l'obélisque. */
export const onObelisk = (type, wall, y, size, tag) => onSide(type, OBELISK, wall, 0, y, size, tag);

function onSide(type, { x, z, width, depth }, wall, along, y, size, tag) {
  const out = FACING[wall];
  const [nx, nz] = [Math.round(Math.sin(out)), Math.round(Math.cos(out))];
  return onWall(type, wall, x + (nx * width) / 2 + Math.abs(nz) * along, y, z + (nz * depth) / 2 + Math.abs(nx) * along, size, tag);
}
