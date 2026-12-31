// Mobilier du parc. Chaque fonction ajoute ses pièces au Kit, dans le repère de l'objet : sol en y = 0, avant vers +Z.
import * as THREE from 'three';
import { box } from '../../geometry.js';
import { BANDSTAND, FOUNTAIN, OBELISK, SEESAW, SLIDE, SWING, TAG_WALL, bandstandColumns } from './plan.js';

const WOOD = 0x8a6242;
const IRON = 0x2f3a38;
const STONE = 0xd9d2c2;
const RED = 0xb8402f;
const YELLOW = 0xd9a227;
const BLUE = 0x3f6f8f;

/** Repère d'un objet posé en (x, z) et tourné de `angle`. */
const frame = (x, y, z, angle = 0) => new THREE.Matrix4().makeRotationY(angle).setPosition(x, y, z);
/** Ajoute des pièces dans un même repère : put(matière, géométrie, [x, y, z], couleur, rotation). */
const placer = (kit, parent) => (material, geometry, at, color, turn) => kit.add(material, geometry, { at, color, turn, parent });
const rod = (radius, length, sides = 8) => new THREE.CylinderGeometry(radius, radius, length, sides);
const lathe = (points, sides) => new THREE.LatheGeometry(points.map(([radius, y]) => new THREE.Vector2(radius, y)), sides);

/** Toit à pans : `corners` [x, z] au bord, sens antihoraire vu du dessus, réunis au sommet. UV en mètres. */
function hipRoof(corners, rise) {
  const positions = [];
  const uvs = [];
  corners.forEach(([x0, z0], i) => {
    const [x1, z1] = corners[(i + 1) % corners.length];
    const width = Math.hypot(x1 - x0, z1 - z0);
    const slope = Math.hypot(rise, Math.hypot((x0 + x1) / 2, (z0 + z1) / 2));
    positions.push(x0, 0, z0, x1, 0, z1, 0, rise, 0);
    uvs.push(0, 0, width, 0, width / 2, slope);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

export function addPavilion(kit, { x, z, width, depth, height, rise, angle, wall, tint = 0xffffff, roof, door, windows }) {
  const put = placer(kit, frame(x, 0, z, angle));
  const front = depth / 2;
  const shade = (px, py) => 0.8 + 0.2 * Math.min(1, (py + height / 2) / 0.9);
  kit.add(wall, box(width, height, depth), { at: [0, height / 2, 0], color: tint, shade, parent: frame(x, 0, z, angle) });
  const [w, d] = [width / 2 + 0.4, depth / 2 + 0.4];
  put('paint', box(width + 0.8, 0.14, depth + 0.8), [0, height + 0.07, 0], 0xe4e2da);
  put('roof', hipRoof([[-w - 0.05, d + 0.05], [w + 0.05, d + 0.05], [w + 0.05, -d - 0.05], [-w - 0.05, -d - 0.05]], rise), [0, height + 0.14, 0], roof);
  put('stone', box(0.3, 0.3, 0.3), [0, height + rise + 0.1, 0], STONE);

  put('stone', box(1.3, 2.3, 0.06), [0, 1.15, front], STONE);
  put('paint', box(1.06, 2.16, 0.06), [0, 1.08, front + 0.02], door);
  for (const y of [0.6, 1.55]) put('paint', box(0.78, 0.72, 0.03), [0, y, front + 0.055], new THREE.Color(door).multiplyScalar(1.35));
  put('steel', rod(0.025, 0.16), [0.4, 1.08, front + 0.09]);
  put('stone', box(1.6, 0.12, 0.5), [0, 0.06, front + 0.2], STONE);
  for (const wx of windows) {
    put('stone', box(1.34, 1.34, 0.06), [wx, 1.7, front], STONE);
    put('window', new THREE.PlaneGeometry(1.1, 1.1), [wx, 1.7, front + 0.034]);
    for (const [bw, bh] of [[0.05, 1.1], [1.1, 0.05]]) put('paint', box(bw, bh, 0.04), [wx, 1.7, front + 0.04], 0xe4e2da);
    put('stone', box(1.5, 0.09, 0.24), [wx, 1.0, front + 0.06], STONE);
  }
}

export function addTagWall(kit) {
  const { x, z, width, depth, height } = TAG_WALL;
  kit.add('greyBrick', box(width, height, depth), { at: [x, height / 2, z] });
  kit.add('stone', box(width + 0.12, 0.1, depth + 0.14), { at: [x, height + 0.05, z], color: STONE });
}

export function addObelisk(kit) {
  const { x, z, width, height } = OBELISK;
  const put = placer(kit, frame(x, 0, z));
  put('stone', box(width, height, width), [0, height / 2, 0], STONE);
  put('stone', box(width + 0.24, 0.14, width + 0.24), [0, height + 0.07, 0], STONE);
  put('stone', box(width + 0.3, 0.14, width + 0.3), [0, 0.07, 0], STONE);
  const shaft = new THREE.CylinderGeometry(0.42, 0.66, 3.4, 4, 1).rotateY(Math.PI / 4).toNonIndexed();
  shaft.computeVertexNormals();
  put('stone', shaft, [0, height + 0.14 + 1.7, 0], 0xcfc7b4);
  const tip = new THREE.ConeGeometry(0.42, 0.5, 4).rotateY(Math.PI / 4).toNonIndexed();
  tip.computeVertexNormals();
  put('paint', tip, [0, height + 3.79, 0], 0xb39a5e);
}

export function addFountain(kit) {
  const { radius, height } = FOUNTAIN;
  const flat = (points) => {
    const geometry = lathe(points, 8).rotateY(Math.PI / 8).toNonIndexed();
    geometry.computeVertexNormals();
    return geometry;
  };
  const put = placer(kit, frame(FOUNTAIN.x, 0.1, FOUNTAIN.z));
  // Margelle octogonale, plus large en haut, puis l'intérieur du bassin.
  put('stone', flat([[radius - 0.1, 0], [radius - 0.1, height - 0.2], [radius, height - 0.16], [radius, height - 0.1], [radius - 0.42, height - 0.1], [radius - 0.42, 0]]), [0, 0, 0], STONE);
  put('water', new THREE.CircleGeometry(radius - 0.4, 8, Math.PI / 8).rotateX(-Math.PI / 2), [0, height - 0.22, 0]);
  put('stone', lathe([[0.5, 0], [0.42, 0.3], [0.2, 0.5], [0.16, 1], [0.3, 1.15], [1.05, 1.36], [1.12, 1.44], [1.02, 1.44], [0.3, 1.3], [0, 1.3]], 28), [0, 0, 0], STONE);
  put('water', new THREE.CircleGeometry(1.03, 28).rotateX(-Math.PI / 2), [0, 1.41, 0]);
  put('stone', lathe([[0.16, 1.3], [0.1, 1.8], [0.16, 1.9], [0.5, 2.05], [0.54, 2.1], [0, 2.02]], 24), [0, 0, 0], STONE);
  put('stone', new THREE.SphereGeometry(0.17, 16, 10), [0, 2.24, 0], STONE);
  // Rideau d'eau qui déborde de chaque vasque.
  put('fall', new THREE.CylinderGeometry(1.12, 1.24, 1.06, 32, 1, true), [0, 0.9, 0]);
  put('fall', new THREE.CylinderGeometry(0.54, 0.6, 0.66, 24, 1, true), [0, 1.76, 0]);
}

export function addBandstand(kit) {
  const { x, z, radius, height } = BANDSTAND;
  const put = placer(kit, frame(x, 0.1, z));
  const columns = bandstandColumns().map(([cx, cz]) => [cx - x, cz - z]);
  columns.forEach(([cx, cz], i) => {
    put('paint', lathe([[0.11, 0], [0.11, 0.08], [0.07, 0.14], [0.055, 0.5], [0.05, height - 0.3], [0.1, height - 0.12], [0.12, height]], 12), [cx, 0, cz], 0xe4e2da);
    const [nx, nz] = columns[(i + 1) % 8];
    const length = Math.hypot(nx - cx, nz - cz);
    const turn = [0, Math.atan2(nx - cx, nz - cz) - Math.PI / 2, 0];
    const middle = (y) => [(cx + nx) / 2, y, (cz + nz) / 2];
    put('paint', box(length, 0.26, 0.09), middle(height - 0.02), 0x35594c, turn);
    // Arc décoratif sous la frise.
    put('paint', new THREE.TorusGeometry(length / 2 - 0.05, 0.022, 6, 16, Math.PI).scale(1, 0.34, 1), middle(height - 0.52), 0x35594c, turn);
  });
  const edge = (r) => Array.from({ length: 8 }, (_, i) => {
    const angle = Math.PI / 8 + (i * Math.PI) / 4;
    return [Math.sin(angle) * r, Math.cos(angle) * r];
  });
  put('roof', hipRoof(edge(radius + 0.35), 1.5), [0, height + 0.1, 0], 0x5f7c72);
  const ceiling = new THREE.CircleGeometry(radius + 0.35, 8, Math.PI / 8).rotateX(Math.PI / 2);
  put('paint', ceiling, [0, height + 0.1, 0], 0xcfc9b8);
  put('paint', lathe([[0.2, 0], [0.1, 0.16], [0.05, 0.3], [0.1, 0.42], [0.02, 0.8], [0, 0.82]], 12), [0, height + 1.52, 0], 0xb39a5e);
  // Bordure de pierre autour du plancher dallé.
  const rim = lathe([[radius - 0.16, 0.004], [radius, 0.004], [radius, -0.06]], 8).rotateY(Math.PI / 8).toNonIndexed();
  rim.computeVertexNormals();
  put('stone', rim, [0, 0, 0], STONE);
}

export function addBench(kit, { x, z, angle }) {
  const put = placer(kit, frame(x, 0.05, z, angle));
  for (let i = 0; i < 4; i++) put('paint', box(1.8, 0.035, 0.1), [0, 0.47, 0.2 - i * 0.125], WOOD);
  for (let i = 0; i < 3; i++) put('paint', box(1.8, 0.1, 0.03), [0, 0.62 + i * 0.135, -0.235 - i * 0.03], WOOD, [-0.2, 0, 0]);
  for (const side of [-0.72, 0.72]) {
    put('paint', box(0.06, 0.46, 0.06), [side, 0.22, 0.19], IRON);
    put('paint', box(0.06, 1, 0.06), [side, 0.46, -0.24], IRON, [-0.12, 0, 0]);
    put('paint', box(0.06, 0.05, 0.5), [side, 0.43, 0], IRON);
    put('paint', box(0.05, 0.04, 0.46), [side, 0.68, 0], IRON);
    put('paint', box(0.05, 0.24, 0.05), [side, 0.56, 0.2], IRON);
  }
}

export function addPicnicTable(kit, { x, z }) {
  const put = placer(kit, frame(x, 0.05, z));
  for (let i = 0; i < 5; i++) put('paint', box(1.8, 0.04, 0.14), [0, 0.76, -0.3 + i * 0.15], WOOD);
  for (const side of [-1, 1]) {
    for (const n of [0, 1]) put('paint', box(1.8, 0.04, 0.13), [0, 0.45, side * (0.62 + n * 0.14)], WOOD);
    put('paint', box(0.07, 0.07, 1.6), [side * 0.65, 0.4, 0], WOOD);
    for (const lean of [-1, 1]) put('paint', box(0.07, 0.9, 0.09), [side * 0.65, 0.38, lean * 0.42], WOOD, [-lean * 0.45, 0, 0]);
  }
}

export function addSwing(kit) {
  const { x, z, width, depth } = SWING;
  const put = placer(kit, frame(x, 0.1, z));
  const height = 2.25;
  put('paint', rod(0.045, width + 0.3, 12), [0, height, 0], BLUE, [0, 0, Math.PI / 2]);
  const lean = Math.atan2(depth / 2, height);
  for (const side of [-1, 1]) {
    for (const way of [-1, 1]) {
      put('paint', rod(0.04, Math.hypot(depth / 2, height), 10), [(side * width) / 2, height / 2, (way * depth) / 4], BLUE, [-way * lean, 0, 0]);
    }
    const seat = side * 0.8;
    put('paint', box(0.46, 0.04, 0.2), [seat, 0.48, 0], 0x23282a);
    for (const end of [-0.21, 0.21]) put('steel', rod(0.009, height - 0.48, 5), [seat + end, (height + 0.48) / 2, 0]);
  }
}

export function addSlide(kit) {
  const { x, z, width, length } = SLIDE;
  const put = placer(kit, frame(x, 0.1, z));
  const top = 1.55;
  const [from, to] = [-length / 2 + 1.25, length / 2 - 0.35];
  const slope = Math.atan2(top - 0.25, to - from);
  const run = Math.hypot(top - 0.25, to - from);
  const middle = [0, (top + 0.25) / 2, (from + to) / 2];
  put('paint', box(width, 0.04, run), middle, YELLOW, [slope, 0, 0]);
  put('paint', box(width, 0.04, 0.4), [0, 0.25, to + 0.18], YELLOW);
  for (const side of [-1, 1]) {
    put('paint', box(0.05, 0.2, run), [(side * width) / 2, middle[1] + 0.09, middle[2]], RED, [slope, 0, 0]);
    put('paint', box(0.05, 0.25, 0.4), [(side * width) / 2, 0.18, to + 0.18], RED);
    for (const pz of [from, from - 0.7]) put('paint', rod(0.035, top + 0.85), [(side * width) / 2, (top + 0.85) / 2, pz], BLUE);
    put('paint', rod(0.028, 0.72), [(side * width) / 2, top + 0.8, from - 0.35], BLUE, [Math.PI / 2, 0, 0]);
    put('paint', rod(0.028, Math.hypot(top, 0.5)), [(side * width) / 2, top / 2, from - 0.95], BLUE, [Math.atan2(0.5, top), 0, 0]);
  }
  put('paint', box(width, 0.05, 0.75), [0, top, from - 0.35], WOOD);
  for (let i = 1; i < 6; i++) put('paint', rod(0.02, width), [0, (i * top) / 6, from - 1.2 + (i * 0.5) / 6], BLUE, [0, 0, Math.PI / 2]);
}

export function addSeesaw(kit) {
  const { x, z, length } = SEESAW;
  const put = placer(kit, frame(x, 0.1, z));
  const lean = 0.2;
  put('paint', box(length, 0.05, 0.22), [0, 0.42, 0], RED, [0, 0, lean]);
  put('paint', rod(0.07, 0.4, 12), [0, 0.35, 0], BLUE, [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) {
    put('paint', box(0.08, 0.4, 0.06), [0, 0.18, side * 0.16], BLUE);
    const at = side * (length / 2 - 0.45);
    put('paint', rod(0.018, 0.34), [at * Math.cos(lean), 0.42 + at * Math.sin(lean), 0], BLUE, [Math.PI / 2, 0, 0]);
    put('paint', rod(0.018, 0.24), [at * Math.cos(lean), 0.54 + at * Math.sin(lean), 0], BLUE);
  }
}

/** Grille d'entrée fermée, entre deux piliers. */
export function addGate(kit, x, width) {
  const put = placer(kit, frame(x, 0, 0, Math.PI / 2));
  for (const side of [-1, 1]) {
    put('stone', box(0.7, 2.9, 0.7), [side * (width / 2 + 0.35), 1.45, 0], STONE);
    put('stone', box(0.9, 0.16, 0.9), [side * (width / 2 + 0.35), 2.98, 0], STONE);
    put('stone', new THREE.SphereGeometry(0.26, 18, 12), [side * (width / 2 + 0.35), 3.28, 0], STONE);
  }
  const bars = Math.round(width / 0.16);
  for (let i = 0; i <= bars; i++) {
    const at = (i / bars - 0.5) * width;
    const height = 2.1 + 0.5 * Math.sin((i / bars) * Math.PI);
    put('paint', rod(0.014, height, 6), [at, 0.12 + height / 2, 0], IRON);
    put('paint', new THREE.ConeGeometry(0.03, 0.14, 6), [at, 0.19 + height, 0], 0xb39a5e);
  }
  for (const y of [0.25, 1.2, 2]) put('paint', box(width, 0.05, 0.05), [0, y, 0], IRON);
  put('paint', box(0.08, 2.5, 0.08), [0, 1.3, 0], IRON);
}
