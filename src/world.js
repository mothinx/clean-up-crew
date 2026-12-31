import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createDaylight, createStreet } from './street.js';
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
    brick: textured('brick', 2.2),
    greyBrick: textured('greyBrick', 2.2),
    plaster: textured('plaster', 3),
    concrete: textured('concrete', 3),
    roof: textured('roof', 2.4),
    wood: textured('wood', 1),
    trim: plain(0xd3d3cf),
    glass: plain(0x3c4a55, { roughness: 0.15, metalness: 0.3 }),
    metal: plain(0x4a4f54, { roughness: 0.5, metalness: 0.4 }),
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

  // Un seul maillage par matériau : toute la ville tient en une vingtaine de draw calls.
  const meshes = [];
  for (const [name, geometries] of parts) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), materials[name]);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    meshes.push(mesh);
    scene.add(mesh);
  }

  const street = createStreet(scene, STREET_LAYOUT, anisotropy);
  createDaylight(scene);

  return { meshes: [...meshes, ...street.meshes], colliders: [...colliders, ...street.colliders] };
}
