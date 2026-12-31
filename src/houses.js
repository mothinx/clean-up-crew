import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createInteriors, createSurface } from './houseTextures.js';

// Les taches sont posées à plat sur ces murs (voir stains.js). Au rez-de-chaussée, rien ne doit
// dépasser du mur à droite de la porte ni au milieu des côtés, sinon la tache serait cachée.
export const HOUSE = { width: 9, depth: 8, z: 12 };

const SLATE = 0x6f747c;
const CLAY = 0xa9705a;
const BROWN = 0x7d6a5f;
export const HOUSES = [
  { x: -14, side: -1, height: 4, wall: 'brick', roof: BROWN, door: 0x2f4a3c, quoins: true },
  { x: 0, side: -1, height: 5.8, wall: 'plaster', tint: 0xf2eadb, roof: SLATE, door: 0x5a2e2a, shutters: 0x5f7480, antenna: true },
  { x: 14, side: -1, height: 4, wall: 'greyBrick', roof: CLAY, door: 0x2f4258, shutters: 0x47606f },
  { x: -14, side: 1, height: 5.8, wall: 'greyBrick', roof: SLATE, door: 0x6a4a2e, quoins: true, antenna: true },
  { x: 0, side: 1, height: 4, wall: 'brick', roof: SLATE, door: 0x33383d },
  { x: 14, side: 1, height: 4, wall: 'plaster', tint: 0xdde0dc, roof: CLAY, door: 0x3f5a50, shutters: 0x5c7466, antenna: true },
];

const PLINTH = 0.5;
const ROOF_RISE = 2;
const EAVE = 0.35; // débord du toit devant et derrière
const VERGE = 0.3; // débord du toit sur les côtés
const RECESS = 0.14; // retrait des fenêtres et des portes dans le mur
const WINDOW = { width: 1.4, height: 1.2 };
const DOOR = { width: 1.1, height: 2.2 };

const WHITE = 0xe4e2da;
const STONE = 0xf2ece0;
const CEMENT = 0xc2c0b8;
const ZINC = 0x7e8489;
const DARK = 0x2c3034;

/** Rassemble des pièces par matériau. Chaque sommet porte une couleur : teinte et ombre douce. */
class Builder {
  #parts = new Map();

  add(material, geometry, matrix, color = 0xffffff, shade = null) {
    const { position } = geometry.attributes;
    const tint = new THREE.Color(color);
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const light = shade ? shade(position.getY(i)) : 1;
      colors.set([tint.r * light, tint.g * light, tint.b * light], i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (!this.#parts.has(material)) this.#parts.set(material, []);
    this.#parts.get(material).push(geometry.applyMatrix4(matrix));
  }

  has(material) {
    return this.#parts.has(material);
  }

  merge(material) {
    return mergeGeometries(this.#parts.get(material));
  }
}

const place = (x, y, z, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);

// Boîte dont les UV sont en mètres.
export function box(width, height, depth) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const faces = [[depth, height], [depth, height], [width, depth], [width, depth], [width, height], [width, height]];
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = faces[Math.floor(i / 4)];
    uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  }
  return geometry;
}

/** Faces planes, chacune donnée par ses sommets dans le sens inverse des aiguilles d'une montre et leurs UV. */
function polygons(faces) {
  const positions = [];
  const uvs = [];
  const index = [];
  for (const points of faces) {
    const first = positions.length / 3;
    for (const [x, y, z, u, v] of points) {
      positions.push(x, y, z);
      uvs.push(u, v);
    }
    for (let i = 2; i < points.length; i++) index.push(first, first + i - 1, first + i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Mur plan percé d'ouvertures `{ x, y, width, height }` (x, y : centre). */
function wallPanel(width, bottom, top, openings, levels = []) {
  const inside = (value, min, max) => value > min && value < max;
  const cuts = (values, min, max) =>
    [...new Set([min, ...values.filter((value) => inside(value, min, max)), max])].sort((a, b) => a - b);
  const xs = cuts(openings.flatMap((o) => [o.x - o.width / 2, o.x + o.width / 2]), -width / 2, width / 2);
  const ys = cuts([...levels, ...openings.flatMap((o) => [o.y - o.height / 2, o.y + o.height / 2])], bottom, top);
  const faces = [];
  for (let i = 1; i < xs.length; i++) {
    for (let j = 1; j < ys.length; j++) {
      const [x0, x1, y0, y1] = [xs[i - 1], xs[i], ys[j - 1], ys[j]];
      const open = openings.some((o) =>
        Math.abs((x0 + x1) / 2 - o.x) < o.width / 2 && Math.abs((y0 + y1) / 2 - o.y) < o.height / 2);
      if (!open) faces.push([[x0, y0, 0, x0, y0], [x1, y0, 0, x1, y0], [x1, y1, 0, x1, y1], [x0, y1, 0, x0, y1]]);
    }
  }
  return polygons(faces);
}

/** Épaisseur du mur visible autour d'une ouverture. */
function reveal(width, height) {
  const x = width / 2;
  const y = height / 2;
  const d = RECESS;
  return polygons([
    [[-x, -y, 0, d, 0], [-x, -y, -d, 0, 0], [-x, y, -d, 0, height], [-x, y, 0, d, height]],
    [[x, -y, -d, d, 0], [x, -y, 0, 0, 0], [x, y, 0, 0, height], [x, y, -d, d, height]],
    [[-x, y, -d, 0, d], [x, y, -d, width, d], [x, y, 0, width, 0], [-x, y, 0, 0, 0]],
    [[-x, -y, 0, 0, d], [x, -y, 0, width, d], [x, -y, -d, width, 0], [-x, -y, -d, 0, 0]],
  ]);
}

function createMaterials(anisotropy) {
  const surface = (name, options) =>
    new THREE.MeshStandardMaterial({ ...createSurface(name, anisotropy), vertexColors: true, roughness: 0.92, ...options });
  return {
    brick: surface('brick'),
    greyBrick: surface('greyBrick'),
    plaster: surface('plaster'),
    roof: surface('roof', { roughness: 0.8 }),
    stone: surface('stone'),
    paint: surface('paint', { roughness: 0.5 }),
    glass: new THREE.MeshStandardMaterial({
      map: createInteriors(anisotropy),
      roughness: 0.05,
      metalness: 0.45,
      userData: { glow: 0xffb45e }, // S'allume quand le lieu revit (revival/colours.js).
    }),
    mask: new THREE.MeshBasicMaterial({
      colorWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
  };
}

/** `houses` : maisons à construire. `materials` : ceux d'un premier appel, pour partager les textures. */
export function createHouses(scene, anisotropy, { houses = HOUSES, materials = createMaterials(anisotropy) } = {}) {
  const builder = new Builder();
  const colliders = [];
  const proxies = [];
  let interior = 0;

  for (const house of houses) addHouse(house);

  function addHouse({ x, side, height, wall, tint = 0xffffff, roof, door, shutters, quoins, antenna }) {
    const { width, depth, z } = HOUSE;
    // Repère local : façade vers +Z, tournée vers la rue.
    const root = place(x, 0, side * z, 0, side > 0 ? Math.PI : 0);
    const faceAt = (angle, distance) => root.clone().multiply(place(Math.sin(angle) * distance, 0, Math.cos(angle) * distance, 0, angle));
    const put = (material, geometry, matrix, color, { parent = root, shade } = {}) =>
      builder.add(material, geometry, parent.clone().multiply(matrix), color, shade);
    const twoFloors = height > 5;

    // Ombre douce au pied du mur et sous le débord du toit.
    const levels = [PLINTH + 0.6, height - 0.7];
    const shadeWall = (underEaves) => (y) =>
      Math.min(0.82 + 0.18 * Math.min(1, y / (PLINTH + 0.6)), underEaves ? 0.72 + 0.28 * Math.min(1, (height - y) / 0.7) : 1);

    const front = { parent: faceAt(0, depth / 2) };
    const back = { parent: faceAt(Math.PI, depth / 2) };
    const windowsAt = (xs, y) => xs.map((wx) => ({ x: wx, y, ...WINDOW }));
    const ground = windowsAt([-2.9, 2.9], 1.9);
    const upper = twoFloors ? windowsAt([-2.9, 0, 2.9], 4.4) : [];
    const doorway = { x: 0, y: 0.05 + DOOR.height / 2, ...DOOR };

    for (const face of [front, back]) {
      const openings = [doorway, ...ground, ...upper];
      const shade = shadeWall(true);
      put('stone', wallPanel(width, 0, PLINTH, openings), place(0, 0, 0), CEMENT, { ...face, shade });
      put(wall, wallPanel(width, PLINTH, height, openings, levels), place(0, 0, 0), tint, { ...face, shade });
      for (const opening of [...ground, ...upper]) addWindow(face, opening, face === front && (shutters && (twoFloors ? opening.y > 3 : true)));
      addDoor(face, face === front ? door : 0x8b8a84, face === front);
    }
    for (const angle of [Math.PI / 2, -Math.PI / 2]) {
      const face = { parent: faceAt(angle, width / 2) };
      const shade = shadeWall(false);
      put('stone', wallPanel(depth, 0, PLINTH, []), place(0, 0, 0), CEMENT, { ...face, shade });
      put(wall, wallPanel(depth, PLINTH, height, [], levels), place(0, 0, 0), tint, { ...face, shade });
      const half = depth / 2;
      put(wall, polygons([[[-half, height, 0, -half, height], [half, height, 0, half, height], [0, height + ROOF_RISE, 0, 0, height + ROOF_RISE]]]),
        place(0, 0, 0), tint, face);
      addVent(face);
    }

    if (twoFloors) {
      // Bandeau entre les deux étages, au-dessus des taches.
      put('stone', box(width + 0.08, 0.16, depth + 0.08), place(0, 3.12, 0), STONE);
    }
    if (quoins) addQuoins();
    addRoof();
    addChimney();

    // Repli simple pour la visée de l'outil : le volume de la maison, sans ses détails.
    const rayHeight = height + ROOF_RISE;
    const w = width / 2;
    const d = depth / 2;
    const body = new THREE.BoxGeometry(width, height, depth).translate(0, height / 2, 0);
    const top = polygons([
      [[-w - VERGE, height, d, 0, 0], [w + VERGE, height, d, 0, 0], [w + VERGE, rayHeight, 0, 0, 0], [-w - VERGE, rayHeight, 0, 0, 0]],
      [[w + VERGE, height, -d, 0, 0], [-w - VERGE, height, -d, 0, 0], [-w - VERGE, rayHeight, 0, 0, 0], [w + VERGE, rayHeight, 0, 0, 0]],
      [[w, height, d, 0, 0], [w, height, -d, 0, 0], [w, rayHeight, 0, 0, 0]],
      [[-w, height, -d, 0, 0], [-w, height, d, 0, 0], [-w, rayHeight, 0, 0, 0]],
    ]);
    proxies.push(body.applyMatrix4(root), top.applyMatrix4(root));
    colliders.push({ minX: x - w, maxX: x + w, minZ: side * z - d, maxZ: side * z + d });

    function addWindow(face, { x: wx, y: wy }, withShutters) {
      const at = (px, py, pz, ...rotation) => place(wx + px, wy + py, pz, ...rotation);
      const { width: ww, height: wh } = WINDOW;
      put(wall, reveal(ww, wh), at(0, 0, 0), new THREE.Color(tint).multiplyScalar(0.8), face);

      // Vitre : une des quatre pièces de la texture.
      const glass = new THREE.PlaneGeometry(ww, wh);
      const cell = interior++ % 4;
      const { uv } = glass.attributes;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + (cell % 2)) / 2, (uv.getY(i) + Math.floor(cell / 2)) / 2);
      put('glass', glass, at(0, 0, -RECESS + 0.02), 0xffffff, face);

      // Châssis à deux battants avec petits bois
      const bar = (bw, bh, bx, by, bz = -RECESS + 0.045, bd = 0.06) => put('paint', box(bw, bh, bd), at(bx, by, bz), WHITE, face);
      for (const s of [-1, 1]) {
        bar(0.07, wh, s * (ww / 2 - 0.035), 0);
        bar(ww, 0.07, 0, s * (wh / 2 - 0.035));
        bar(ww / 2 - 0.1, 0.028, s * (ww / 4 - 0.005), 0.2, -RECESS + 0.035, 0.03);
      }
      bar(0.1, wh, 0, 0, -RECESS + 0.05, 0.07);
      put('paint', box(0.02, 0.1, 0.03), at(0.02, -0.08, -RECESS + 0.1), DARK, face);

      // Appui, puis encadrement (enduit) ou linteau (brique)
      put('stone', box(1.8, 0.1, 0.3), at(0, -wh / 2 - 0.05, -0.01), STONE, face);
      if (wall === 'plaster') {
        for (const s of [-1, 1]) put('stone', box(0.1, wh, 0.06), at(s * (ww / 2 + 0.05), 0, 0), STONE, face);
        put('stone', box(ww + 0.2, 0.12, 0.08), at(0, wh / 2 + 0.06, 0), STONE, face);
      } else {
        put('stone', box(ww + 0.3, 0.2, 0.06), at(0, wh / 2 + 0.1, 0), STONE, face);
      }
      if (face === front) maskOpening(wx, wy, ww, wh);
      if (withShutters) for (const s of [-1, 1]) addShutter(face, wx + s * 1.1, wy, s);
    }

    // Persienne ouverte, plaquée contre le mur
    function addShutter(face, sx, sy, s) {
      const [sw, sh] = [0.58, WINDOW.height + 0.06];
      const bar = (bw, bh, bx, by, bd = 0.04, ...rotation) =>
        put('paint', box(bw, bh, bd), place(sx + bx, sy + by, 0.04, ...rotation), shutters, face);
      for (const e of [-1, 1]) {
        bar(0.07, sh, e * (sw / 2 - 0.035), 0);
        bar(sw, 0.08, 0, e * (sh / 2 - 0.04));
        put('paint', box(0.12, 0.03, 0.02), place(sx - s * (sw / 2 - 0.03), sy + e * 0.42, 0.065), DARK, face);
      }
      bar(sw, 0.08, 0, 0);
      put('paint', box(sw - 0.1, sh - 0.1, 0.01), place(sx, sy, 0.024), new THREE.Color(shutters).multiplyScalar(0.45), face);
      for (const e of [-1, 1]) {
        for (let i = 0; i < 7; i++) bar(sw - 0.13, 0.066, 0, e * (0.085 + i * 0.068), 0.01, 0.6);
      }
    }

    function addDoor(face, color, main) {
      const { width: dw, height: dh } = DOOR;
      const { y: cy } = doorway;
      const bottom = cy - dh / 2;
      put(wall, reveal(dw, dh), place(0, cy, 0), new THREE.Color(tint).multiplyScalar(0.75), face);
      put('paint', box(dw, dh, 0.04), place(0, cy, -RECESS), color, face);
      for (const s of [-1, 1]) put('paint', box(0.06, dh, 0.07), place(s * (dw / 2 - 0.03), cy, -RECESS + 0.04), WHITE, face);
      put('paint', box(dw, 0.06, 0.07), place(0, bottom + dh - 0.03, -RECESS + 0.04), WHITE, face);
      // Panneaux moulurés : cadre en relief, fond creux, plate-bande au centre
      const panels = [[0.5, 0.62], [1.25, 0.62], [1.86, 0.32]];
      for (const [py, ph] of panels) {
        for (const s of [-1, 1]) {
          const px = s * 0.225;
          for (const e of [-1, 1]) {
            put('paint', box(0.36, 0.03, 0.04), place(px, bottom + py + (e * ph) / 2, -RECESS + 0.03), color, face);
            put('paint', box(0.03, ph, 0.04), place(px + e * 0.168, bottom + py, -RECESS + 0.03), color, face);
          }
          const glazed = main && ph < 0.4;
          put('paint', box(0.25, ph - 0.1, 0.02), place(px, bottom + py, -RECESS + 0.025), glazed ? 0x3a444c : color, face);
        }
      }
      const brass = 0xb39a5e;
      put('paint', box(0.045, 0.2, 0.012), place(0.44, bottom + 1.02, -RECESS + 0.028), brass, face);
      put('paint', box(0.12, 0.022, 0.022), place(0.4, bottom + 1.05, -RECESS + 0.07), brass, face);
      put('paint', box(0.022, 0.022, 0.05), place(0.45, bottom + 1.05, -RECESS + 0.045), brass, face);

      // Encadrement et seuil
      for (const s of [-1, 1]) put('stone', box(0.1, dh, 0.06), place(s * (dw / 2 + 0.05), cy, 0), STONE, face);
      put('stone', box(dw + 0.3, 0.16, 0.08), place(0, bottom + dh + 0.08, 0), STONE, face);
      put('stone', box(1.36, 0.1, 0.5), place(0, 0.09, 0.1), CEMENT, face);
      if (!main) return;

      put('paint', box(0.26, 0.05, 0.012), place(0, bottom + 0.875, -RECESS + 0.028), brass, face);
      put('stone', box(1.5, 0.1, 1.55), place(0, 0.03, 0.78), CEMENT, face); // allée jusqu'au trottoir
      put('paint', box(0.6, 0.02, 0.36), place(0, 0.09, 0.56), 0x4b443c, face); // paillasson
      maskOpening(0, cy, dw, dh);

      // Marquise en tuiles sur deux consoles
      const slope = 0.42;
      put('roof', box(1.9, 0.05, 0.68), place(0, 2.66, 0.28, slope), roof, face);
      put('paint', box(1.9, 0.09, 0.03), place(0, 2.49, 0.58), WHITE, face);
      put('paint', box(1.84, 0.02, 0.62), place(0, 2.62, 0.28, slope), new THREE.Color(WHITE).multiplyScalar(0.7), face);
      for (const s of [-1, 1]) {
        put('paint', box(0.06, 0.42, 0.05), place(s * 0.82, 2.42, 0.03), WHITE, face);
        put('paint', box(0.06, 0.05, 0.6), place(s * 0.82, 2.4, 0.26, -0.45), WHITE, face);
      }
      // Applique et boîte aux lettres, à gauche de la porte
      put('paint', box(0.1, 0.16, 0.03), place(-1, 2.02, 0.015), DARK, face);
      put('paint', box(0.03, 0.03, 0.12), place(-1, 2.07, 0.08), DARK, face);
      put('paint', new THREE.CylinderGeometry(0.03, 0.085, 0.07, 8), place(-1, 2.08, 0.14), DARK, face);
      put('paint', new THREE.CylinderGeometry(0.055, 0.045, 0.13, 8), place(-1, 1.98, 0.14), 0xfff1cf, face);
      put('paint', box(0.3, 0.34, 0.12), place(-1, 1.3, 0.06), DARK, face);
      put('paint', box(0.32, 0.03, 0.15), place(-1, 1.485, 0.07), DARK, face);
      put('paint', box(0.2, 0.025, 0.01), place(-1, 1.4, 0.123), 0x8d9296, face);
    }

    // Ferme l'ouverture pour les taches seulement : une tache qui déborde sur une fenêtre
    // s'arrête au bord du mur au lieu de flotter devant la vitre.
    function maskOpening(mx, my, mw, mh) {
      put('mask', new THREE.PlaneGeometry(mw, mh), place(mx, my, 0.014), 0xffffff, front);
    }

    // Grille d'aération du grenier
    function addVent(face) {
      const y = height + 0.85;
      put('paint', box(0.56, 0.56, 0.02), place(0, y, 0.01), DARK, face);
      for (const e of [-1, 1]) {
        put('stone', box(0.08, 0.72, 0.07), place(e * 0.32, y, 0.02), STONE, face);
        put('stone', box(0.72, 0.08, 0.07), place(0, y + e * 0.32, 0.02), STONE, face);
      }
      for (let i = -3; i <= 3; i++) put('paint', box(0.56, 0.075, 0.012), place(0, y + i * 0.08, 0.035, 0.6), WHITE, face);
    }

    // Pierres d'angle
    function addQuoins() {
      const out = 0.02;
      const stoneHeight = 0.28;
      for (let i = 0; PLINTH + (i + 1) * 0.295 < height - 0.05; i++) {
        const [a, b] = i % 2 ? [0.34, 0.2] : [0.2, 0.34];
        const y = PLINTH + i * 0.295 + stoneHeight / 2 + 0.01;
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            put('stone', box(a + out, stoneHeight, b + out),
              place(sx * (width / 2 + out - (a + out) / 2), y, sz * (depth / 2 + out - (b + out) / 2)),
              new THREE.Color(STONE).multiplyScalar(0.88 + ((i * 7 + sx + sz * 2 + 9) % 5) * 0.03));
          }
        }
      }
    }

    function addRoof() {
      const half = depth / 2;
      const slope = Math.atan2(ROOF_RISE, half);
      const cos = Math.cos(slope);
      const span = width + VERGE * 2;
      const slab = (half + EAVE) / cos;
      for (const angle of [0, Math.PI]) {
        // Repère d'un versant : origine au faîtage, +Z vers le bas de la pente.
        const parent = root.clone().multiply(place(0, height + ROOF_RISE, 0, 0, angle)).multiply(place(0, 0, 0, slope));
        const plane = { parent };
        put('paint', box(span - 0.04, 0.03, slab), place(0, 0.025, slab / 2), new THREE.Color(WHITE).multiplyScalar(0.62), plane);
        put('roof', box(span, 0.07, slab + 0.06), place(0, 0.075, (slab + 0.06) / 2), roof, plane);
        for (const s of [-1, 1]) {
          put('paint', box(0.035, 0.2, slab + 0.02), place((s * span) / 2, 0, slab / 2), WHITE, plane);
          put('paint', box(0.07, 0.025, slab + 0.06), place((s * span) / 2, 0.118, slab / 2), ZINC, plane);
        }

        // Planche de rive et gouttière demi-ronde
        const eave = { parent: root.clone().multiply(place(0, height - (EAVE * ROOF_RISE) / half, 0, 0, angle)) };
        const edge = half + EAVE;
        put('paint', box(span - 0.04, 0.2, 0.03), place(0, 0, edge - 0.015), WHITE, eave);
        const gutter = (radius, open) => new THREE.CylinderGeometry(radius, radius, span, 8, 1, open, -Math.PI / 2, Math.PI);
        put('paint', gutter(0.075, true).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), place(0, 0.045, edge + 0.075), ZINC, eave);
        put('paint', box(span, 0.012, 0.13), place(0, 0.005, edge + 0.075), DARK, eave);
        put('paint', box(span, 0.018, 0.018), place(0, 0.045, edge + 0.15), ZINC, eave);
        for (const s of [-1, 1]) put('paint', box(0.012, 0.075, 0.15), place((s * span) / 2, 0.008, edge + 0.075), ZINC, eave);

        // Descente d'eau à l'angle gauche, avec son coude sous le toit
        const px = -width / 2 + 0.07;
        const pipe = (length) => new THREE.CylinderGeometry(0.04, 0.04, length, 8, 1, true);
        const eaveY = height - (EAVE * ROOF_RISE) / half;
        const reach = edge + 0.075 - (half + 0.06);
        const drop = 0.32;
        put('paint', pipe(Math.hypot(reach, drop) + 0.03), place(px, -0.03 - drop / 2, half + 0.06 + reach / 2, Math.atan2(reach, drop)), ZINC, eave);
        const bottom = 0.14;
        const length = eaveY - 0.03 - drop - bottom;
        put('paint', pipe(length), place(px, bottom - eaveY + length / 2, half + 0.06), ZINC, eave);
        for (let y = 0.7; y < length; y += 1.4) {
          put('paint', box(0.12, 0.035, 0.11), place(px, y - eaveY, half + 0.055), ZINC, eave);
        }
        put('paint', pipe(0.16), place(px, bottom - eaveY - 0.02, half + 0.11, -0.8), ZINC, eave);
      }

      // Tuiles faîtières
      const count = Math.round(span / 0.4);
      const step = span / count;
      for (let i = 0; i < count; i++) {
        const cap = new THREE.CylinderGeometry(0.125, 0.14, step + 0.03, 8, 1, true, -Math.PI / 2, Math.PI);
        put('roof', cap.rotateX(-Math.PI / 2).rotateY(Math.PI / 2), place(-span / 2 + (i + 0.5) * step, height + ROOF_RISE + 0.04, 0), roof);
      }
    }

    function addChimney() {
      const [cx, cz] = [2.4, -1.6];
      const roofY = height + ROOF_RISE * (1 + cz / (depth / 2));
      const top = height + 2.75;
      const at = (y, ...rest) => place(cx, y, cz, ...rest);
      put(wall === 'plaster' ? 'brick' : wall, box(0.7, top - roofY + 0.5, 0.7), at((top + roofY - 0.5) / 2), 0xffffff);
      put('paint', box(0.78, 0.5, 0.78), at(roofY + 0.1), ZINC); // solin en zinc
      put('stone', box(0.82, 0.07, 0.82), at(top - 0.12), STONE);
      put('stone', box(0.92, 0.1, 0.92), at(top), STONE);
      for (const s of [-1, 1]) {
        put('paint', new THREE.CylinderGeometry(0.1, 0.125, 0.36, 10), place(cx + s * 0.18, top + 0.22, cz), 0xa8694f);
        put('paint', new THREE.CylinderGeometry(0.08, 0.08, 0.01, 10), place(cx + s * 0.18, top + 0.402, cz), 0x1c1a19);
      }
      if (!antenna) return;
      const mast = top + 1.3;
      const [ax, az] = [cx - 0.38, cz];
      put('paint', box(0.03, 1.8, 0.03), place(ax, mast - 0.9, az), ZINC);
      put('paint', box(0.02, 0.02, 1.1), place(ax, mast - 0.05, az), ZINC);
      for (let i = 0; i < 7; i++) put('paint', box(0.62 - i * 0.05, 0.012, 0.012), place(ax, mast - 0.05, az - 0.5 + i * 0.16), ZINC);
    }
  }

  for (const [name, material] of Object.entries(materials)) {
    if (!builder.has(name)) continue;
    const mesh = new THREE.Mesh(builder.merge(name), material);
    const isMask = name === 'mask';
    mesh.castShadow = mesh.receiveShadow = !isMask;
    // Après les vitres, avant les taches (transparentes, donc dessinées en dernier).
    if (isMask) mesh.renderOrder = 1;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
  }

  /** `target` n'est pas affiché : il sert seulement au lancer de rayon de l'outil. */
  return { target: new THREE.Mesh(mergeGeometries(proxies)), colliders, materials };
}
