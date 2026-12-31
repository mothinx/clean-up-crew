import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createTexture } from './textures.js';

// Plan du quartier, en mètres. La rue suit l'axe X, les maisons sont de chaque côté.
export const HALF_LENGTH = 24;
export const HALF_WIDTH = 19;
const ROAD = 4;
const SIDEWALK = 6.5;

export const HOUSE = { width: 9, depth: 8, z: 12 };
const HOUSES = [
  { x: -14, side: -1, height: 4, wall: 'brick' },
  { x: 0, side: -1, height: 5.8, wall: 'plaster' },
  { x: 14, side: -1, height: 4, wall: 'greyBrick' },
  { x: -14, side: 1, height: 5.8, wall: 'greyBrick' },
  { x: 0, side: 1, height: 4, wall: 'brick' },
  { x: 14, side: 1, height: 4, wall: 'plaster' },
];

/** Hauteur du sol à une position donnée (route, trottoir ou herbe). */
export function groundHeight(z) {
  const distance = Math.abs(z);
  if (distance < ROAD) return 0;
  return distance < SIDEWALK ? 0.1 : 0.05;
}

// Boîte dont les UV sont en mètres, pour que les textures gardent la même échelle partout.
function box(width, height, depth) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const faces = [[depth, height], [depth, height], [width, depth], [width, depth], [width, height], [width, height]];
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = faces[Math.floor(i / 4)];
    uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  }
  return geometry;
}

export function createWorld(scene, anisotropy) {
  const textured = (name, metres, roughness = 0.95) => {
    const map = createTexture(name, metres, anisotropy);
    return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness });
  };
  const plain = (color, options) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...options });
  const materials = {
    asphalt: textured('asphalt', 3),
    paving: textured('paving', 2.5),
    grass: textured('grass', 2.5),
    brick: textured('brick', 2.2),
    greyBrick: textured('greyBrick', 2.2),
    plaster: textured('plaster', 3),
    concrete: textured('concrete', 3),
    roof: textured('roof', 2.4),
    wood: textured('wood', 1),
    trim: plain(0xd3d3cf),
    glass: plain(0x3c4a55, { roughness: 0.15, metalness: 0.3 }),
    metal: plain(0x4a4f54, { roughness: 0.5, metalness: 0.4 }),
    paint: plain(0xc4c4bd),
    leaves: plain(0x5f6b50, { flatShading: true }),
  };

  const parts = new Map(Object.keys(materials).map((name) => [name, []]));
  const colliders = [];

  const add = (material, geometry, x, y, z, { rx = 0, ry = 0, parent } = {}) => {
    const matrix = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0)).setPosition(x, y, z);
    if (parent) matrix.premultiply(parent);
    parts.get(material).push(geometry.applyMatrix4(matrix));
  };
  const block = (x, z, width, depth) =>
    colliders.push({ minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 });

  // Sols
  const length = HALF_LENGTH * 2;
  add('asphalt', box(length, 0.2, ROAD * 2), 0, -0.1, 0);
  for (const side of [-1, 1]) {
    add('paving', box(length, 0.2, SIDEWALK - ROAD), 0, 0, (side * (ROAD + SIDEWALK)) / 2);
    add('grass', box(length, 0.2, HALF_WIDTH - SIDEWALK), 0, -0.05, (side * (SIDEWALK + HALF_WIDTH)) / 2);
  }
  for (let x = -21; x <= 21; x += 4.2) add('paint', box(2, 0.02, 0.15), x, 0, 0);

  // Mur d'enceinte
  const wall = (x, z, width, depth) => {
    add('concrete', box(width, 3, depth), x, 1.5, z);
    add('trim', box(width + 0.1, 0.12, depth + 0.1), x, 3.06, z);
    block(x, z, width, depth);
  };
  for (const side of [-1, 1]) {
    wall(side * (HALF_LENGTH + 0.2), 0, 0.4, HALF_WIDTH * 2 + 0.8);
    wall(0, side * (HALF_WIDTH + 0.2), length, 0.4);
  }

  for (const house of HOUSES) addHouse(house);

  function addHouse({ x, side, height, wall: wallMaterial }) {
    const { width, depth } = HOUSE;
    const roofHeight = 2;
    // Repère local : façade vers +Z, tournée vers la rue.
    const parent = new THREE.Matrix4().makeRotationY(side > 0 ? Math.PI : 0).setPosition(x, 0, side * HOUSE.z);
    const put = (material, geometry, px, py, pz, options) => add(material, geometry, px, py, pz, { ...options, parent });
    const front = depth / 2;

    put(wallMaterial, box(width, height, depth), 0, height / 2, 0);

    const slope = Math.atan2(roofHeight, depth / 2);
    const slab = Math.hypot(depth / 2, roofHeight) + 0.4;
    for (const s of [-1, 1]) {
      put('roof', box(width + 0.7, 0.16, slab), 0,
        height + roofHeight + 0.08 - (Math.sin(slope) * slab) / 2, (s * Math.cos(slope) * slab) / 2, { rx: s * slope });
      const gable = new THREE.Shape([
        new THREE.Vector2(-depth / 2, 0), new THREE.Vector2(depth / 2, 0), new THREE.Vector2(0, roofHeight),
      ]);
      put(wallMaterial, new THREE.ShapeGeometry(gable), (s * width) / 2, height, 0, { ry: (s * Math.PI) / 2 });
    }
    put('greyBrick', box(0.7, 1.6, 0.7), 2.4, height + 1.8, -1.6);

    put('trim', box(1.3, 2.3, 0.08), 0, 1.15, front);
    put('wood', box(1.04, 2.14, 0.08), 0, 1.07, front + 0.03);
    put('metal', box(0.07, 0.07, 0.1), 0.38, 1.05, front + 0.1);
    put('concrete', box(1.6, 0.1, SIDEWALK - ROAD - 0.95), 0, 0.03, front + 0.74);

    const addWindow = (wx, wy) => {
      put('trim', box(1.6, 1.4, 0.08), wx, wy, front);
      put('glass', box(0.66, 1.16, 0.08), wx - 0.36, wy, front + 0.02);
      put('glass', box(0.66, 1.16, 0.08), wx + 0.36, wy, front + 0.02);
      put('concrete', box(1.8, 0.1, 0.24), wx, wy - 0.74, front + 0.05);
    };
    for (const wx of [-2.9, 2.9]) addWindow(wx, 1.9);
    if (height > 5) for (const wx of [-2.9, 0, 2.9]) addWindow(wx, 4.4);

    block(x, side * HOUSE.z, width, depth);
  }

  // Mobilier urbain
  for (const [x, side] of [[-7, -1], [7, 1], [21, -1], [-21, 1]]) {
    const z = side * 4.5;
    add('metal', new THREE.CylinderGeometry(0.06, 0.09, 4.6, 8), x, 2.4, z);
    add('metal', box(0.1, 0.08, 1.2), x, 4.7, z - side * 0.5);
    add('trim', box(0.24, 0.08, 0.5), x, 4.64, z - side * 0.95);
    block(x, z, 0.2, 0.2);
  }
  for (const [x, z] of [[-9, 6.1], [5.2, -6.1], [19.3, 6.1]]) {
    add('metal', new THREE.CylinderGeometry(0.32, 0.27, 0.95, 14), x, 0.55, z);
    add('trim', new THREE.CylinderGeometry(0.35, 0.35, 0.08, 14), x, 1.05, z);
    block(x, z, 0.6, 0.6);
  }
  for (const [x, z] of [[-7, -11], [7, -13], [-7, 13], [7, 11], [21.5, -13], [-21.5, 12]]) {
    add('wood', new THREE.CylinderGeometry(0.14, 0.2, 2.4, 8), x, 1.2, z);
    // Géométrie indexée, comme toutes les autres, pour pouvoir les fusionner.
    add('leaves', new THREE.SphereGeometry(1.35, 7, 5), x, 3.2, z);
    add('leaves', new THREE.SphereGeometry(0.95, 7, 5), x + 0.6, 4.1, z + 0.3);
    block(x, z, 0.4, 0.4);
  }

  // Un seul maillage par matériau : toute la ville tient en une quinzaine de draw calls.
  const meshes = [];
  for (const [name, geometries] of parts) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), materials[name]);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    meshes.push(mesh);
    scene.add(mesh);
  }

  // Ciel couvert et lumière douce
  scene.background = new THREE.Color(0xa3a9ad);
  scene.fog = new THREE.Fog(0xa3a9ad, 30, 340);
  scene.add(new THREE.HemisphereLight(0xdfe6ec, 0x6d6a64, 2.2));
  const sun = new THREE.DirectionalLight(0xfff3e2, 1.7);
  sun.position.set(-14, 26, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 28, bottom: -28, near: 1, far: 70 });
  sun.shadow.normalBias = 0.05;
  scene.add(sun);

  return { meshes, colliders };
}
