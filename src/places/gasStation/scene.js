import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  CANOPY, CAR, COLUMNS, HALF_LENGTH, HALF_WIDTH, ISLAND, ISLANDS, PROPS, PUMPS, SHOP, SIDEWALK, SIDEWALK_PARTS,
  TOTEM, WASH, groundHeight,
} from './layout.js';
import { Builder, block, box, cylinder } from './parts.js';
import { CAR_SIZE, PROP_MODELS, buildCar, buildPump } from './props.js';
import { GOLD, NAVY, createSignTexture, panel } from './signs.js';

const WALL_HEIGHT = 3;
const WHITE = 0xe9e8e2;
const CREAM = 0xf0eadb;
const TEAL = 0x2a7f9e;
const GREY = 0x8d9498;
const DARK = 0x2a2e31;
const PAINT_LINE = 0xd8d6cb;

/**
 * Formes de la station, sans textures, pour servir aussi aux tests. `geometries` : une par matière.
 * `colliders` : obstacles du joueur. `targets` : ce que visent les outils, réduit à des boîtes,
 * car le jeu teste chaque triangle à chaque frame.
 */
export function buildStation() {
  const builder = new Builder();
  const colliders = [];
  const targets = [];
  const add = (...part) => builder.add(...part);
  /** Volume plein : arrête le joueur et les outils. */
  const solid = (area, bottom, top) => {
    colliders.push(area);
    targets.push(block(area, bottom, top));
  };
  const around = (x, z, width, depth) => ({ minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 });
  /** Pose un modèle de props.js : `put` déplace chaque pièce. */
  const placing = (x, y, z) => (material, geometry, color, metres) => add(material, geometry.translate(x, y, z), color, metres);

  addGround();
  addMarks();
  addOuterWalls();
  addShop();
  addCanopy();
  addWash();
  addTotem();
  buildCar(placing(CAR.x, 0, CAR.z));
  solid(around(CAR.x, CAR.z, CAR_SIZE.width, CAR_SIZE.length), 0, CAR_SIZE.height * 0.7);
  for (const [name, x, z] of PROPS) {
    const { size, build } = PROP_MODELS[name];
    const y = groundHeight(x, z);
    build(placing(x, y, z));
    if (size) solid(around(x, z, size[0], size[2]), y, y + size[1]);
  }

  function addGround() {
    const ground = (material, area, top, metres) => {
      add(material, block(area, top - 0.2, top), 0xffffff, metres);
      targets.push(block(area, top - 0.2, top));
    };
    ground('paving', { minX: -HALF_LENGTH, maxX: HALF_LENGTH, minZ: -HALF_WIDTH, maxZ: SIDEWALK.from }, 0, 6);
    ground('asphalt', { minX: -HALF_LENGTH, maxX: HALF_LENGTH, minZ: SIDEWALK.from, maxZ: HALF_WIDTH }, 0, 3);
    for (const { from, to } of SIDEWALK_PARTS) {
      ground('kerb', { minX: from, maxX: to, minZ: SIDEWALK.from, maxZ: SIDEWALK.to }, SIDEWALK.height, 1);
    }
    for (const { x, z } of ISLANDS) ground('kerb', around(x, z, ISLAND.width, ISLAND.depth), ISLAND.height, 1);
  }

  /** Peinture au sol. */
  function addMarks() {
    const line = (x, z, width, depth, color = PAINT_LINE) =>
      add('mark', new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(x, 0.004, z), color);
    const middle = (SIDEWALK.to + HALF_WIDTH) / 2;
    for (let x = -18; x < HALF_LENGTH; x += 4) line(x, middle, 2, 0.14);
    // Places de parking, à gauche de la boutique.
    for (const x of [-18.6, -15.4]) line(x, CAR.z, 0.12, 5);
    // Flèches des deux entrées, puis couloir du lavage.
    for (const [x, turn] of [[-11, 0], [8, Math.PI]]) {
      const arrow = new THREE.BufferGeometry();
      arrow.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, 0, -0.9], 3));
      arrow.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      arrow.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
      arrow.setIndex([0, 1, 2]);
      add('mark', arrow.rotateY(turn).translate(x, 0.004, turn ? 5.2 : 4.6), PAINT_LINE);
      line(x, turn ? 4.5 : 5.3, 0.24, 1.4);
    }
    for (const x of [WASH.minX + 0.6, WASH.maxX - 0.6]) line(x, WASH.maxZ + 2, 0.14, 3.6, GOLD);
  }

  function addOuterWalls() {
    const thickness = 0.4;
    const wall = (x, z, width, depth) => {
      const area = around(x, z, width, depth);
      add('concrete', block(area, 0, WALL_HEIGHT), 0xffffff, 3);
      add('kerb', box(width + 0.12, 0.09, depth + 0.12, x, WALL_HEIGHT, z), 0xffffff, 1);
      solid(area, 0, WALL_HEIGHT);
    };
    for (const side of [-1, 1]) {
      wall(side * (HALF_LENGTH + thickness / 2), 0, thickness, HALF_WIDTH * 2 + thickness * 2);
      wall(0, side * (HALF_WIDTH + thickness / 2), HALF_LENGTH * 2, thickness);
    }
  }

  /** Boutique. À droite de la vitrine et sur les côtés, le mur reste plat pour les taches. */
  function addShop() {
    const { minX, maxX, maxZ, height } = SHOP;
    const middle = (minX + maxX) / 2;
    add('plaster', block(SHOP, 0, height), CREAM, 1);
    solid(SHOP, 0, height);
    // Bandeau de l'enseigne et corniche, au-dessus des taches.
    add('paint', box(maxX - minX + 0.3, 0.8, 0.3, middle, 2.95, maxZ + 0.05), NAVY);
    add('paint', box(maxX - minX + 0.34, 0.1, 0.34, middle, 2.95, maxZ + 0.05), GOLD);
    add('sign', panel('brand', 6.4, 0.8).translate(-5, 3.35, maxZ + 0.205));
    add('paint', box(maxX - minX + 0.24, 0.16, SHOP.maxZ - SHOP.minZ, middle, height, (SHOP.minZ + maxZ) / 2 + 0.12), GREY);
    // Vitrines et porte : l'image de l'intérieur derrière un cadre.
    const opening = (name, x, width, bottom, top) => {
      add('glass', panel(name, width, top - bottom).translate(x, (bottom + top) / 2, maxZ + 0.012));
      for (const side of [-1, 1]) add('paint', box(0.08, top - bottom + 0.08, 0.1, x + side * (width / 2), bottom - 0.04, maxZ), DARK);
      for (const y of [bottom - 0.04, top - 0.04]) add('paint', box(width + 0.08, 0.08, 0.1, x, y, maxZ), DARK);
    };
    opening('window', -9.4, 5, 0.6, 2.7);
    opening('door', -5, 2.3, 0.05, 2.7);
    opening('window', -1.7, 3.2, 0.6, 2.7);
    for (const x of [-10.65, -8.15, -1.7]) add('paint', box(0.06, 2.1, 0.08, x, 0.6, maxZ), DARK);
    add('sign', panel('poster', 0.62, 1).translate(-7.45, 1.75, maxZ + 0.03));
    add('paint', box(2.3, 0.02, 0.9, -5, 0, maxZ + 0.55), 0x3a3d3f);
    // Climatiseur sur le toit.
    add('paint', box(1.6, 0.7, 1, 0.6, height + 0.16, -12), WHITE);
    add('paint', cylinder(0.36, 0.36, 0.04, 0.6, height + 0.86, -12), DARK);
  }

  function addCanopy() {
    const { x, z, width, depth, bottom, top } = CANOPY;
    add('paint', box(width - 0.2, top - bottom - 0.12, depth - 0.2, x, bottom + 0.06, z), WHITE);
    targets.push(box(width, top - bottom, depth, x, bottom, z));
    const height = top - bottom;
    for (const side of [-1, 1]) {
      add('paint', box(width, height, 0.12, x, bottom, z + side * (depth / 2)), NAVY);
      add('paint', box(0.12, height, depth, x + side * (width / 2), bottom, z), NAVY);
      add('paint', box(width + 0.04, 0.1, 0.16, x, bottom, z + side * (depth / 2)), GOLD);
      add('paint', box(0.16, 0.1, depth + 0.04, x + side * (width / 2), bottom, z), GOLD);
      const turn = side > 0 ? 0 : Math.PI;
      add('sign', panel('brand', 5.6, 0.7).rotateY(turn).translate(x, bottom + 0.45, z + side * (depth / 2 + 0.065)));
      add('sign', panel('brand', 5.6, 0.7).rotateY(side * (Math.PI / 2)).translate(x + side * (width / 2 + 0.065), bottom + 0.45, z));
    }
    // Dalles lumineuses sous le plafond.
    for (const dx of [-5, 0, 5]) for (const dz of [-2.4, 2.4]) add('light', box(1.5, 0.05, 0.6, x + dx, bottom + 0.03, z + dz));

    for (const island of ISLANDS) {
      for (const dx of COLUMNS) {
        const area = around(island.x + dx, island.z, 0.32, 0.32);
        add('paint', block(area, ISLAND.height, bottom + 0.06), WHITE);
        add('paint', box(0.38, 0.9, 0.38, island.x + dx, ISLAND.height, island.z), NAVY);
        add('paint', box(0.4, 0.08, 0.4, island.x + dx, ISLAND.height + 0.9, island.z), GOLD);
        solid(area, 0, bottom);
      }
      for (const dx of PUMPS) {
        buildPump(placing(island.x + dx, ISLAND.height, island.z));
        solid(around(island.x + dx, island.z, 1, 0.5), 0, ISLAND.height + 1.87);
      }
    }
  }

  /** Lavage auto. Les murs intérieurs restent plats devant les brosses, pour les taches. */
  function addWash() {
    const { minX, maxX, minZ, maxZ, height, wall, opening } = WASH;
    const middle = (minX + maxX) / 2;
    const depth = (minZ + maxZ) / 2;
    const walls = [
      { minX, maxX: minX + wall, minZ, maxZ },
      { minX: maxX - wall, maxX, minZ, maxZ },
      { minX: minX + wall, maxX: maxX - wall, minZ, maxZ: minZ + wall },
    ];
    for (const area of walls) {
      add('plaster', block(area, 0, height), 0xdfe8ea, 1);
      solid(area, 0, height);
    }
    const roof = [maxX - minX + 0.2, 0.2, maxZ - minZ + 0.1, middle, height, depth + 0.05];
    add('paint', box(...roof), GREY);
    targets.push(box(...roof));
    const front = [maxX - minX + 0.12, height - opening, 0.3, middle, opening, maxZ];
    add('paint', box(...front), TEAL);
    targets.push(box(...front));
    add('sign', panel('wash', 3.1, 0.8).translate(middle, opening + 0.4, maxZ + 0.16));
    for (const x of [middle - 1.7, middle + 1.7]) add('light', box(0.16, 0.05, 6, x, height - 0.06, depth));
    // Portique et brosses, au fond du tunnel.
    const z = -12.4;
    for (const side of [-1, 1]) {
      const x = middle + side * 2.4;
      add('paint', box(0.2, 3.5, 0.3, middle + side * 3.1, 0, z), GOLD);
      add('paint', cylinder(0.07, 0.07, 3.2, x, 0.15, z), GREY);
      brush(new THREE.Matrix4().makeTranslation(x, 1.6, z), 2.6, side > 0 ? TEAL : NAVY);
      solid(around(x + side * 0.3, z, 1.5, 0.95), 0, 3);
    }
    add('paint', box(6.4, 0.25, 0.3, middle, 3.3, z), GOLD);
    brush(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(middle, 2.75, z + 0.1), 3.6, 0xb5443a, 0.36);
    targets.push(box(3.6, 0.8, 0.8, middle, 2.35, z));
    add('sign', panel('washRules', 0.7, 0.95).rotateY(-Math.PI / 2).translate(minX - 0.012, 1.7, maxZ - 0.7));
  }

  /** Brosse rotative : des lamelles autour d'un axe vertical, puis placées par `matrix`. */
  function brush(matrix, length, color, radius = 0.45) {
    const shades = [color, new THREE.Color(color).multiplyScalar(0.7).getHex()];
    for (let n = 0; n < 22; n++) {
      const fin = box(radius, length, 0.025, radius / 2 + 0.03, -length / 2).rotateY((n / 22) * Math.PI * 2);
      add('paint', fin.applyMatrix4(matrix), shades[n % 2]);
    }
  }

  function addTotem() {
    const { x, z } = TOTEM;
    const base = groundHeight(x, z);
    add('paint', box(0.36, 5.9, 1.7, x, base, z), NAVY);
    add('paint', box(0.42, 0.14, 1.76, x, base + 5.9, z), GOLD);
    for (const side of [-1, 1]) add('sign', panel('totem', 1.6, 3.06).rotateY(side * (Math.PI / 2)).translate(x + side * 0.185, base + 4.25, z));
    solid(around(x, z, 0.4, 1.74), 0, base + 6);
  }

  return { geometries: builder.merge(), colliders, targets: [mergeGeometries(targets)] };
}

/** Les textures viennent du quartier, sauf les enseignes. */
function createMaterials({ street, houses }, anisotropy) {
  const signs = createSignTexture(anisotropy);
  const standard = (options) => new THREE.MeshStandardMaterial({ vertexColors: true, ...options });
  const { map, normalMap, roughnessMap } = street.road;
  return {
    paving: street.paving,
    kerb: street.kerb,
    concrete: street.wall,
    plaster: houses.plaster,
    // La matière de la rue contient déjà ses marques au sol : on ne reprend que ses textures.
    asphalt: standard({ map, normalMap, roughnessMap }),
    paint: standard({ roughness: 0.5, metalness: 0.05 }),
    sign: standard({ map: signs, roughness: 0.55 }),
    glass: standard({ map: signs, roughness: 0.12, metalness: 0.1, userData: { glow: 0xffd9a0 } }),
    mark: standard({ roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    light: new THREE.MeshBasicMaterial({ color: 0xfdfbf0 }),
  };
}

/** Ajoute la station à la scène. `meshes` : surfaces visées par les outils, jamais affichées. */
export function createGasStation(scene, { anisotropy, materials: shared }) {
  const { geometries, colliders, targets } = buildStation();
  const materials = createMaterials(shared, anisotropy);
  for (const [name, geometry] of geometries) {
    const mesh = new THREE.Mesh(geometry, materials[name]);
    mesh.castShadow = name !== 'mark' && name !== 'light';
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
  }
  return { meshes: targets.map((geometry) => new THREE.Mesh(geometry)), colliders };
}
