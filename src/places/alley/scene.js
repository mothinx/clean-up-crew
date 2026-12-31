// Construction de la ruelle à partir de son plan (plan.js). Une pièce de plus par matière ne coûte aucun draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder, box, place, polygons, reveal, wallPanel } from '../../geometry.js';
import { createRandom } from '../../random.js';
import { FACING } from '../placement.js';
import { ALONG, AXIS, BLOCKS, EAST, FACADES, LINES, NORTH, PROPS, SOUTH, WEST, YARD } from './plan.js';
import { PROP_MODELS } from './props.js';

const PLINTH = 0.35;
const RECESS = 0.16;
const WINDOW = { width: 1.2, height: 1.4 };
const DOOR = { width: 1.1, height: 2.15 };
const DEPTH = 6; // Profondeur des immeubles, qui cache le vide derrière une façade plus basse.
const DRAIN = 0.45;

const CEMENT = 0xb4b1a8;
const STONE = 0xd9d3c6;
const IRON = 0x33383b;
const ZINC = 0x7e8489;
const FRAME = 0xd6d3ca;
const CLOTHES = [0xd9d6cf, 0x8a3f3c, 0x4e6a86, 0xc9a24e, 0x5f7a63, 0xb9b4c4];

/** Côtés d'un objet posé au sol, une fois tourné. */
const footprint = ([name, x, z, quarters]) => {
  const { size: [width, height, depth] } = PROP_MODELS[name];
  const [w, d] = quarters % 2 ? [depth, width] : [width, depth];
  return [x - w / 2, x + w / 2, z - d / 2, z + d / 2, height];
};

/** Obstacles du joueur et volumes simples que visent les outils : le jeu teste chaque triangle à chaque frame. */
export function alleyShape() {
  const blocks = [...BLOCKS, ...PROPS.map(footprint)];
  const solids = blocks.map(([minX, maxX, minZ, maxZ, height]) =>
    new THREE.BoxGeometry(maxX - minX, height, maxZ - minZ).translate((minX + maxX) / 2, height / 2, (minZ + maxZ) / 2));
  const floor = new THREE.PlaneGeometry(EAST - WEST, SOUTH - YARD.north).rotateX(-Math.PI / 2);
  solids.push(floor.translate((EAST + WEST) / 2, 0, (SOUTH + YARD.north) / 2));
  return {
    targets: [mergeGeometries(solids)],
    colliders: blocks.map(([minX, maxX, minZ, maxZ]) => ({ minX, maxX, minZ, maxZ })),
  };
}

/** Tout ce qui se voit, sans textures : un Builder avec une matière par nom de materials.js. */
export function buildScenery() {
  const builder = new Builder();
  const put = (...piece) => builder.add(...piece);
  addGround(put);
  Object.values(FACADES).forEach((facade) => addFacade(put, facade));
  addEnds(put);
  for (const line of LINES) addLine(put, line);
  for (const [name, x, z, quarters] of PROPS) {
    const root = place(x, 0, z, 0, (quarters * Math.PI) / 2);
    PROP_MODELS[name].build((material, geometry, matrix, color) => put(material, geometry, root.clone().multiply(matrix), color));
  }
  return builder;
}

function addGround(put) {
  // Sol plus sombre au pied des murs, comme une ombre douce.
  const walls = BLOCKS.map(([minX, maxX, minZ, maxZ]) => (x, z) =>
    Math.hypot(Math.max(minX - x, 0, x - maxX), Math.max(minZ - z, 0, z - maxZ)));
  const slab = (material, x0, x1, z0, z1, metres, color) => {
    const [width, depth] = [x1 - x0, z1 - z0];
    const steps = (length) => Math.max(1, Math.round(length / 0.4));
    const geometry = new THREE.PlaneGeometry(width, depth, steps(width), steps(depth)).rotateX(-Math.PI / 2);
    geometry.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / metres, position.getZ(i) / metres);
    const shade = (_, x, z) => 0.6 + 0.4 * Math.min(1, Math.min(...walls.map((distance) => distance(x, z))) / 0.9);
    put(material, geometry, place(0, 0, 0), color, shade);
  };
  const half = DRAIN / 2;
  slab('asphalt', WEST, EAST, NORTH, AXIS - half, 3);
  slab('kerb', WEST, EAST, AXIS - half, AXIS + half, 1, 0xb8b8b4); // Rigole centrale en pierre.
  slab('asphalt', WEST, EAST, AXIS + half, SOUTH, 3);
  slab('paving', YARD.west, YARD.east, YARD.north, NORTH, 2.4);
  // Grilles d'évacuation dans la rigole et une plaque d'égout dans la cour.
  for (const x of [-11, -0.4, 10]) {
    const grate = new THREE.PlaneGeometry(0.6, DRAIN - 0.08).rotateX(-Math.PI / 2);
    const { uv } = grate.attributes;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + uv.getX(i) * 0.5);
    put('iron', grate, place(x, 0.004, AXIS));
  }
  const plate = new THREE.CircleGeometry(0.33, 28).rotateX(-Math.PI / 2);
  const { uv } = plate.attributes;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5);
  put('iron', plate, place(7.6, 0.004, -1.4));
}

function addFacade(put, { facing, line, from, to, height, wall, tint = 0xffffff, windows = [], doors = [], pipes = [], coolers = [], balconies = [], bars, corner }) {
  const angle = FACING[facing];
  const width = to - from;
  const middle = (from + to) / 2;
  const root = facing === 'south' || facing === 'north' ? place(middle, 0, line, 0, angle) : place(line, 0, middle, 0, angle);
  const add = (material, geometry, matrix, color, shade) => put(material, geometry, root.clone().multiply(matrix), color, shade);
  const local = (at) => (at - middle) * ALONG[facing];

  const holes = [
    ...windows.map(({ at, y }) => ({ x: local(at), y, ...WINDOW })),
    ...doors.map(({ at }) => ({ x: local(at), y: DOOR.height / 2, ...DOOR })),
  ];
  // Mur sali vers le bas et ombré sous la corniche.
  const levels = [1.4, height - 0.8];
  const shade = (y) => Math.min(0.72 + 0.28 * Math.min(1, y / 1.4), 0.7 + 0.3 * Math.min(1, (height - y) / 0.8));
  add('stone', wallPanel(width, 0, PLINTH, holes), place(0, 0, 0), CEMENT, shade);
  add(wall, wallPanel(width, PLINTH, height, holes, levels), place(0, 0, 0), tint, shade);
  const w = width / 2;
  // Côtés et toit du volume. À un angle, la façade voisine tient déjà lieu de côté.
  const left = [[-w, 0, -DEPTH, 0, 0], [-w, 0, 0, DEPTH, 0], [-w, height, 0, DEPTH, height], [-w, height, -DEPTH, 0, height]];
  const right = [[w, 0, 0, 0, 0], [w, 0, -DEPTH, DEPTH, 0], [w, height, -DEPTH, DEPTH, height], [w, height, 0, 0, height]];
  const hidden = corner && (local(corner === 'from' ? from : to) < 0 ? left : right);
  add(wall, polygons([
    ...[left, right].filter((side) => side !== hidden),
    [[-w, height, 0, 0, 0], [w, height, 0, width, 0], [w, height, -DEPTH, width, DEPTH], [-w, height, -DEPTH, 0, DEPTH]],
  ]), place(0, 0, 0), tint);
  add('stone', box(width + 0.04, 0.22, 0.3), place(0, height, 0.03), STONE);
  add('stone', box(width, 0.1, 0.16), place(0, height - 0.34, 0.02), STONE);

  for (const { x, y } of holes.slice(0, windows.length)) addWindow(add, x, y, wall, tint, bars && y < 3);
  for (const door of doors) addDoor(add, local(door.at), door, wall, tint);
  for (const at of pipes) addPipe(add, local(at), height);
  for (const { at, y } of coolers) addCooler(add, local(at), y);
  for (const { at, floors, width: span } of balconies) addBalcony(add, local(at), floors, span);
}

function addWindow(add, x, y, wall, tint, bars) {
  const { width, height } = WINDOW;
  add(wall, reveal(width, height, RECESS), place(x, y, 0), new THREE.Color(tint).multiplyScalar(0.75));
  // Une des quatre pièces de la texture des intérieurs.
  const glass = new THREE.PlaneGeometry(width, height);
  const cell = Math.abs(Math.round(x * 3 + y * 5)) % 4;
  const { uv } = glass.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + (cell % 2)) / 2, (uv.getY(i) + Math.floor(cell / 2)) / 2);
  add('glass', glass, place(x, y, 0.02 - RECESS));
  for (const s of [-1, 1]) {
    add('paint', box(0.07, height, 0.06), place(x + s * (width / 2 - 0.035), y, 0.045 - RECESS), FRAME);
    add('paint', box(width, 0.07, 0.06), place(x, y + s * (height / 2 - 0.035), 0.045 - RECESS), FRAME);
  }
  add('paint', box(width, 0.06, 0.06), place(x, y + 0.1, 0.05 - RECESS), FRAME);
  add('stone', box(width + 0.24, 0.1, 0.26), place(x, y - height / 2 - 0.05, 0), STONE);
  add('stone', box(width + 0.24, 0.2, 0.06), place(x, y + height / 2 + 0.1, 0), STONE);
  if (!bars) return;
  for (let bar = -2; bar <= 2; bar++) add('paint', box(0.022, height, 0.022), place(x + bar * 0.23, y, 0.03), IRON);
  for (const s of [-1, 1]) add('paint', box(width + 0.06, 0.035, 0.03), place(x, y + s * 0.45, 0.03), IRON);
}

function addDoor(add, x, { color, awning, sign }, wall, tint) {
  const { width, height } = DOOR;
  const back = 0.02 - RECESS;
  add(wall, reveal(width, height, RECESS), place(x, height / 2, 0), new THREE.Color(tint).multiplyScalar(0.7));
  add('paint', box(width, height, 0.04), place(x, height / 2, back), color);
  // Porte de service en tôle : cadre, renforts, plaque de protection, barre et serrure.
  for (const s of [-1, 1]) add('paint', box(0.07, height, 0.08), place(x + s * (width / 2 - 0.035), height / 2, back + 0.03), IRON);
  add('paint', box(width, 0.07, 0.08), place(x, height - 0.035, back + 0.03), IRON);
  for (const y of [0.75, 1.5]) add('paint', box(width - 0.2, 0.035, 0.03), place(x, y, back + 0.025), color);
  add('paint', box(width - 0.2, 0.3, 0.012), place(x, 0.2, back + 0.027), ZINC);
  add('paint', box(0.035, 0.32, 0.035), place(x + 0.36, 1.1, back + 0.075), ZINC);
  for (const y of [0.96, 1.24]) add('paint', box(0.03, 0.03, 0.06), place(x + 0.36, y, back + 0.045), ZINC);
  add('stone', box(width + 0.3, 0.18, 0.1), place(x, height + 0.09, 0.01), STONE);

  // Applique au-dessus de la porte.
  const lamp = height + (awning ? 1.12 : 0.42);
  if (!sign) {
    add('paint', box(0.12, 0.12, 0.04), place(x, lamp, 0.02), IRON);
    add('paint', box(0.03, 0.03, 0.22), place(x, lamp + 0.03, 0.12), IRON);
    add('paint', new THREE.CylinderGeometry(0.05, 0.15, 0.12, 14, 1, true), place(x, lamp, 0.24), IRON);
    add('glow', new THREE.SphereGeometry(0.055, 10, 8), place(x, lamp - 0.05, 0.24), 0xffd9a0);
  }
  if (awning) {
    // Auvent en toile rayée, tenu par deux tubes.
    const stripes = 9;
    const step = 2.1 / stripes;
    for (let i = 0; i < stripes; i++) {
      const sx = x - 1.05 + (i + 0.5) * step;
      const stripe = i % 2 ? 0xe6dfd0 : awning;
      add('stone', box(step, 0.02, 1.05), place(sx, 2.72, 0.48, 0.42), stripe);
      add('stone', box(step, 0.16, 0.02), place(sx, 2.43, 0.96), stripe);
    }
    for (const s of [-1, 1]) add('paint', box(0.025, 0.025, 0.95), place(x + s * 1.03, 2.5, 0.48), IRON);
  }
  if (sign) {
    add('paint', box(2.1, 0.52, 0.05), place(x, 3.32, 0.03), IRON);
    add('sign', new THREE.PlaneGeometry(2, 0.42), place(x, 3.32, 0.057));
  }
}

function addPipe(add, x, height) {
  const tube = (length, radius = 0.05) => new THREE.CylinderGeometry(radius, radius, length, 10, 1, true);
  add('paint', tube(height - 0.65), place(x, 0.25 + (height - 0.65) / 2, 0.08), ZINC);
  add('paint', tube(0.22), place(x, 0.19, 0.14, -0.85), ZINC);
  add('paint', box(0.24, 0.2, 0.16), place(x, height - 0.4, 0.09), ZINC);
  for (let y = 0.9; y < height - 0.8; y += 1.6) {
    add('paint', tube(0.05, 0.062), place(x, y, 0.08), IRON);
    add('paint', box(0.14, 0.03, 0.05), place(x, y, 0.025), IRON);
  }
}

/** Climatiseur : caisson, grille ronde et deux équerres. */
function addCooler(add, x, y) {
  add('paint', box(0.86, 0.6, 0.32), place(x, y, 0.24), 0xc9c8c0);
  add('paint', new THREE.CylinderGeometry(0.24, 0.24, 0.01, 24), place(x - 0.12, y, 0.403, Math.PI / 2), 0x1f2224);
  for (const radius of [0.08, 0.16, 0.24]) add('paint', new THREE.TorusGeometry(radius, 0.007, 5, 24), place(x - 0.12, y, 0.412), ZINC);
  for (const turn of [0, Math.PI / 2]) add('paint', box(0.48, 0.014, 0.012), place(x - 0.12, y, 0.412, 0, 0, turn), ZINC);
  for (let i = 0; i < 6; i++) add('paint', box(0.13, 0.012, 0.012), place(x + 0.3, y - 0.15 + i * 0.06, 0.402), IRON);
  for (const s of [-1, 1]) {
    add('paint', box(0.04, 0.04, 0.42), place(x + s * 0.3, y - 0.32, 0.21), IRON);
    add('paint', box(0.04, 0.3, 0.04), place(x + s * 0.3, y - 0.46, 0.02), IRON);
  }
}

/** Escalier de secours : une passerelle à garde-corps par étage, reliées par une échelle. */
function addBalcony(add, x, floors, width) {
  const depth = 0.95;
  const iron = (w, h, d, px, py, pz, ...rotation) => add('paint', box(w, h, d), place(x + px, py, pz, ...rotation), IRON);
  floors.forEach((y, level) => {
    for (let i = 0; i < 9; i++) iron(width, 0.03, 0.055, 0, y, 0.08 + i * 0.105);
    iron(width, 0.09, 0.04, 0, y - 0.03, depth);
    for (const s of [-1, 1]) {
      iron(0.04, 0.09, depth, s * (width / 2), y - 0.03, depth / 2);
      iron(0.035, 0.035, depth, s * (width / 2), y + 0.95, depth / 2);
      iron(0.04, 0.035, 1.05, s * (width / 2 - 0.25), y - 0.32, 0.46, -0.6); // Jambe de force
      for (const z of [0.3, 0.62]) iron(0.018, 0.95, 0.018, s * (width / 2), y + 0.47, z);
    }
    for (const rail of [0.5, 0.95]) iron(width, 0.035, 0.035, 0, y + rail, depth);
    const posts = Math.round(width / 0.28);
    for (let i = 0; i <= posts; i++) iron(0.018, 0.95, 0.018, -width / 2 + (i * width) / posts, y + 0.47, depth);
    // Échelle : vers l'étage du dessus, ou repliée au-dessus du sol pour la première passerelle.
    const next = floors[level + 1];
    const [bottom, top] = level === 0 ? [y - 0.35, next ?? y + 1] : [y, y + 1.6];
    for (const s of [-1, 1]) iron(0.035, top - bottom, 0.035, s * 0.2, (top + bottom) / 2, 0.72);
    for (let rung = bottom + 0.15; rung < top; rung += 0.28) iron(0.4, 0.025, 0.025, 0, rung, 0.72);
  });
}

/** Les deux bouts : portail en tôle côté rue, mur de brique au fond. */
function addEnds(put) {
  const span = SOUTH - NORTH;
  const gate = (material, geometry, matrix, color) => put(material, geometry, place(WEST, 0, AXIS, 0, Math.PI / 2).multiply(matrix), color);
  gate('paint', box(span, 2.6, 0.04), place(0, 1.35, -0.04), 0x41555c);
  for (let x = -2.65; x <= 2.66; x += 0.19) gate('paint', box(0.07, 2.5, 0.04), place(x, 1.35, -0.015), 0x4b616a);
  for (const y of [0.12, 1.35, 2.62]) gate('paint', box(span, 0.09, 0.06), place(0, y, 0.01), IRON);
  for (const x of [-2.74, -0.05, 0.05, 2.74]) gate('paint', box(0.09, 2.62, 0.07), place(x, 1.35, 0.015), IRON);
  gate('paint', box(0.3, 0.06, 0.05), place(0, 1.1, 0.06), ZINC);

  const end = (material, geometry, matrix, color) => put(material, geometry, place(EAST, 0, AXIS, 0, -Math.PI / 2).multiply(matrix), color);
  end('stone', wallPanel(span, 0, PLINTH, []), place(0, 0, 0), CEMENT);
  end('brick', wallPanel(span, PLINTH, 3.4, []), place(0, 0, 0), 0xe8e0dc);
  end('stone', box(span, 0.1, 0.5), place(0, 3.45, -0.15), STONE);
}

function addLine(put, { x, y, kind }) {
  const random = createRandom(Math.round(x * 10) + 500);
  const height = (t) => y - 0.32 * 4 * t * (1 - t);
  const z = (t) => NORTH + t * (SOUTH - NORTH);
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(x, height(i / 8), z(i / 8))));
  put('paint', new THREE.TubeGeometry(curve, 16, 0.008, 4), place(0, 0, 0), kind === 'bulbs' ? 0x202224 : 0xc8c4b8);
  if (kind === 'bulbs') {
    for (let i = 1; i < 10; i++) {
      const at = [x, height(i / 10), z(i / 10)];
      put('paint', new THREE.CylinderGeometry(0.018, 0.022, 0.06, 8), place(at[0], at[1] - 0.03, at[2]), 0x202224);
      put('glow', new THREE.SphereGeometry(0.038, 8, 6), place(at[0], at[1] - 0.09, at[2]), 0xffd08a);
    }
    return;
  }
  for (let t = 0.14; t < 0.85;) {
    const width = 0.34 + random() * 0.42;
    const drop = 0.45 + random() * 0.45;
    const center = t + width / 2 / (SOUTH - NORTH);
    const sway = (random() - 0.5) * 0.12;
    const color = CLOTHES[Math.floor(random() * CLOTHES.length)];
    // Un tissu ondulé, avec son envers.
    const cloth = new THREE.PlaneGeometry(width, drop, 8, 3);
    const { position } = cloth.attributes;
    for (let i = 0; i < position.count; i++) {
      const low = 0.5 - position.getY(i) / drop;
      position.setZ(i, Math.sin(position.getX(i) * 22 + center * 9) * 0.028 * low + sway * low);
    }
    cloth.computeVertexNormals();
    const matrix = place(x, height(center) - drop / 2, z(center), 0, Math.PI / 2);
    put('cloth', cloth, matrix, color);
    for (const s of [-1, 1]) {
      put('paint', box(0.015, 0.07, 0.025), place(x, height(center) - 0.01, z(center) + s * (width / 2 - 0.04)), 0xb99a6a);
    }
    t += (width + 0.12 + random() * 0.15) / (SOUTH - NORTH);
  }
}
