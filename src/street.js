import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from './random.js';
import {
  createLeavesTexture, createRoadWear, createSkyTexture, createSurfaceMaps, createTuftTexture, createVariationMap,
} from './streetTextures.js';
import { inWasteZone } from './wasteZones.js';

// Tout l'extérieur sauf les maisons : sols, mur d'enceinte, lampadaires, arbres, ciel et lumière.
const GUTTER = 0.3;
const KERB = 0.15;
const EDGING = 0.08;
const KERB_HEIGHT = 0.1;
const WALL_HEIGHT = 3;
const DASH = { length: 2, width: 0.15, step: 4.2 };
const CROSSING = { x: 7, length: 2.6 };
const HORIZON = 0xa3a9ad;

const LAMPS = [[-7, -1], [7, 1], [21, -1], [-21, 1]];
const BINS = [[-9, 6.1], [5.2, -6.1], [19.3, 6.1]];
const DRAINS = [[-11.8, 0.9], [4, -1.9], [18.8, -1.7]];
const TREES = [[-7, -11], [7, -13], [-7, 13], [7, 11], [21.5, -13], [-21.5, 12]];

/** UV en mètres selon l'orientation de chaque face, `size` mètres par répétition. */
export function projectUV(geometry, sizeX, sizeY = sizeX, originZ = 0) {
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i) - originZ];
    const [nx, ny, nz] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    if (ny >= nx && ny >= nz) uv.setXY(i, x / sizeX, z / sizeY);
    else uv.setXY(i, (nx > nz ? z : x) / sizeX, y / sizeY);
  }
  return geometry;
}

function scaleUV(geometry, u, v) {
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  return geometry;
}

/** Un tube a ses UV dans l'ordre longueur, tour : on les échange pour que l'écorce monte le long du tronc. */
function barkUV(geometry, around, along) {
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * around, uv.getX(i) * along);
  return geometry;
}

export const boxAt = (width, height, depth, x, y, z) => new THREE.BoxGeometry(width, height, depth).translate(x, y, z);

/** Tube conique le long d'une courbe. `radius(t)` : rayon de la base (0) au bout (1). */
export function taperedTube(curve, segments, sides, radius) {
  const geometry = new THREE.TubeGeometry(curve, segments, 1, sides);
  const { position, normal } = geometry.attributes;
  const center = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const t = Math.floor(i / (sides + 1)) / segments;
    curve.getPointAt(t, center);
    const r = radius(t);
    position.setXYZ(i, center.x + normal.getX(i) * r, center.y + normal.getY(i) * r, center.z + normal.getZ(i) * r);
  }
  return geometry;
}

const vector = (x, y, z) => new THREE.Vector3(x, y, z);

function addGround(add, { halfLength, halfWidth, road, sidewalk, drains = DRAINS }) {
  const length = halfLength * 2;
  const paving = sidewalk - road - KERB - EDGING;
  add('road', projectUV(boxAt(length, 0.2, (road - GUTTER) * 2, 0, -0.1, 0), 3));
  for (const side of [-1, 1]) {
    const strip = (from, to, top) => boxAt(length, 0.2, to - from, 0, top - 0.1, (side * (from + to)) / 2);
    add('kerb', projectUV(strip(road - GUTTER, road, 0), 1));

    // Bordure à l'arête arrondie. Le dessus reste à la hauteur du trottoir.
    const bevel = 0.03;
    add('kerb', projectUV(strip(road + bevel, road + KERB, KERB_HEIGHT), 1));
    const face = new THREE.PlaneGeometry(length, KERB_HEIGHT - bevel).rotateY(side > 0 ? Math.PI : 0);
    add('kerb', projectUV(face.translate(0, (KERB_HEIGHT - bevel) / 2, side * road), 1));
    const round = new THREE.CylinderGeometry(bevel, bevel, length, 5, 1, true, 0, Math.PI / 2);
    // Le quart de cylindre passe de l'axe Y à l'axe X, arrondi vers la route et le haut.
    round.rotateZ(Math.PI / 2).rotateX(side > 0 ? -Math.PI / 2 : 0);
    add('kerb', projectUV(round.translate(0, KERB_HEIGHT - bevel, side * (road + bevel)), 1));

    const start = side > 0 ? road + KERB : -(road + KERB + paving);
    add('paving', projectUV(strip(road + KERB, road + KERB + paving, KERB_HEIGHT), paving, paving, start));
    add('kerb', projectUV(strip(sidewalk - EDGING, sidewalk, KERB_HEIGHT), 1));
    add('grass', projectUV(strip(sidewalk, halfWidth, KERB_HEIGHT / 2), 2));
  }

  // Plaques d'égout et grilles du caniveau.
  for (const [x, z] of drains) {
    const plate = new THREE.CircleGeometry(0.33, 28).rotateX(-Math.PI / 2).translate(x, 0.004, z);
    add('iron', scaleUV(plate, 0.5, 1));
  }
  for (const side of [-1, 1]) {
    for (const x of [-15.5, -1, 13.5].filter((at) => Math.abs(at) < halfLength)) {
      const grate = new THREE.PlaneGeometry(0.56, GUTTER - 0.04).rotateX(-Math.PI / 2);
      const { uv } = grate.attributes;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + uv.getX(i) * 0.5);
      add('iron', grate.translate(x, 0.004, side * (road - GUTTER / 2)));
    }
  }
}

function addWalls(add, block, { halfLength, halfWidth }) {
  const wall = (x, z, width, depth) => {
    add('wall', projectUV(boxAt(width, WALL_HEIGHT, depth, x, WALL_HEIGHT / 2, z), 4, WALL_HEIGHT));
    // Couvertine qui déborde, avec une arête plus fine au-dessus.
    add('kerb', projectUV(boxAt(width + 0.12, 0.08, depth + 0.12, x, WALL_HEIGHT + 0.04, z), 1));
    add('kerb', projectUV(boxAt(width - 0.06, 0.05, depth - 0.06, x, WALL_HEIGHT + 0.105, z), 1));
    block(x, z, width, depth);
  };
  // Pilastres : leur position évite les taches du mur (vérifié par test/street.test.js).
  const post = (x, z) => {
    add('wall', projectUV(boxAt(0.36, WALL_HEIGHT, 0.36, x, WALL_HEIGHT / 2, z), 4, WALL_HEIGHT));
    add('kerb', projectUV(boxAt(0.44, 0.1, 0.44, x, WALL_HEIGHT + 0.09, z), 1));
  };
  for (const side of [-1, 1]) {
    wall(side * (halfLength + 0.2), 0, 0.4, halfWidth * 2 + 0.8);
    wall(0, side * (halfWidth + 0.2), halfLength * 2, 0.4);
    for (let z = 2 - halfWidth; z < halfWidth; z += 4) post(side * (halfLength + 0.1), z);
    for (let x = 3 - halfLength; x < halfLength; x += 4) post(x, side * (halfWidth + 0.1));
  }
}

/** Lampadaire tourné vers -Z si `side` est positif, vers +Z sinon. */
export function addLamp(add, x, side, z) {
  // Tourné vers la route : l'axe Z local pointe vers la chaussée.
  const put = (material, geometry) => add(material, geometry.rotateY(side > 0 ? Math.PI : 0).translate(x, KERB_HEIGHT, z));
  const profile = [[0.15, 0], [0.15, 0.03], [0.1, 0.05], [0.095, 0.75], [0.07, 0.82], [0.062, 0.86], [0.045, 4.1]];
  put('steel', new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 14));
  put('steel', new THREE.TorusGeometry(0.066, 0.012, 6, 14).rotateX(Math.PI / 2).translate(0, 0.86, 0));
  put('steel', boxAt(0.09, 0.36, 0.012, 0, 0.48, 0.095));
  for (let n = 0; n < 4; n++) {
    const angle = Math.PI / 4 + (n * Math.PI) / 2;
    put('steel', new THREE.CylinderGeometry(0.014, 0.014, 0.05, 6).translate(Math.cos(angle) * 0.125, 0.05, Math.sin(angle) * 0.125));
  }
  const arm = new THREE.CatmullRomCurve3([vector(0, 4.05, 0), vector(0, 4.4, 0.06), vector(0, 4.6, 0.32), vector(0, 4.64, 0.8)]);
  put('steel', taperedTube(arm, 12, 10, (t) => 0.045 - t * 0.014));
  // Tête plate et arrondie, vitre dessous.
  put('steel', new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.15, 0.09, 0.37).translate(0, 4.6, 1.02));
  put('steel', new THREE.CylinderGeometry(1, 0.94, 0.03, 16).scale(0.15, 1, 0.37).translate(0, 4.59, 1.02));
  put('lens', new THREE.CylinderGeometry(1, 0.8, 0.03, 16).scale(0.115, 1, 0.3).translate(0, 4.566, 1.02));
}

export function addBin(add, x, z) {
  const put = (material, geometry) => add(material, geometry.translate(x, KERB_HEIGHT, z));
  const lathe = (points, sides) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides);
  // Cuve intérieure, ouverte en haut, entourée de lattes et de deux cerclages.
  put('steel', lathe([[0, 0.05], [0.25, 0.05], [0.265, 0.9], [0.245, 0.9], [0.23, 0.3], [0, 0.3]], 20));
  put('steel', lathe([[0.2, 0], [0.24, 0], [0.24, 0.05], [0.2, 0.05]], 20));
  for (let n = 0; n < 20; n++) {
    const slat = new THREE.BoxGeometry(0.062, 0.78, 0.018).translate(0, 0.48, 0.288);
    put('steel', slat.rotateY((n / 20) * Math.PI * 2));
  }
  for (const y of [0.2, 0.76]) put('steel', lathe([[0.27, y - 0.02], [0.303, y - 0.02], [0.303, y + 0.02], [0.27, y + 0.02]], 20));
  put('steel', new THREE.TorusGeometry(0.283, 0.024, 8, 24).rotateX(Math.PI / 2).translate(0, 0.9, 0));
}

const CROWN = [[0, 3.35, 0, 1.15], [0.72, 3.75, 0.3, 0.88], [-0.68, 3.65, -0.36, 0.88], [0.12, 4.45, -0.05, 0.85], [-0.2, 3.3, 0.75, 0.75], [0.3, 3.2, -0.8, 0.72]];

export function addTree(add, random, x, z) {
  const turn = random() * Math.PI * 2;
  const scale = 0.9 + random() * 0.22;
  const place = (geometry) => geometry.rotateY(turn).translate(x, 0, z);
  const trunk = new THREE.CatmullRomCurve3([vector(0, -0.05, 0), vector(0.04, 0.9, 0.03), vector(-0.05, 1.9, 0), vector(0.05, 3.1, 0.04), vector(0.02, 4.1, 0)]);
  const trunkGeometry = taperedTube(trunk, 14, 10, (t) => 0.17 * (1 - t * 0.75) + 0.15 * Math.max(0, 1 - t * 14) ** 2);
  add('bark', place(barkUV(trunkGeometry, 1, 3)));
  for (const [bx, by, bz, size] of CROWN.slice(1)) {
    const from = trunk.getPointAt(0.42 + random() * 0.2);
    const to = vector(bx * scale, by, bz * scale);
    const middle = from.clone().lerp(to, 0.5).add(vector(bx * 0.15, -0.12, bz * 0.15));
    const branch = taperedTube(new THREE.CatmullRomCurve3([from, middle, to]), 6, 6, (t) => 0.065 * size * (1 - t * 0.8));
    add('bark', place(barkUV(branch, 1, 1.5)));
  }
  // Feuillage : petits plans de feuilles, éclairés comme une boule pour rester doux.
  const heart = vector(0, 3.5, 0);
  const point = vector();
  const direction = vector();
  for (const [cx, cy, cz, radius] of CROWN) {
    for (let n = 0; n < 26; n++) {
      direction.set(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize();
      point.set(cx * scale, cy, cz * scale).addScaledVector(direction, radius * (0.55 + random() * 0.4));
      const card = new THREE.PlaneGeometry(1, 1).scale(0.95, 0.95, 1);
      card.rotateZ(random() * 6).rotateX((random() - 0.5) * 2.4).rotateY(random() * 6).translate(point.x, point.y, point.z);
      const { position, normal } = card.attributes;
      for (let i = 0; i < 4; i++) {
        direction.fromBufferAttribute(position, i).sub(heart).normalize();
        normal.setXYZ(i, direction.x, direction.y, direction.z);
      }
      add('leaves', place(card));
    }
  }
}

/**
 * Formes de la rue, sans textures. `geometries` : une par matière. `colliders` : obstacles du joueur.
 * `targets` : ce que visent les outils. Le mobilier y est réduit à des cylindres, car le jeu
 * teste chaque triangle à chaque frame. `layout` peut remplacer les lampadaires, poubelles, arbres et plaques du quartier.
 */
export function buildStreet(layout) {
  const parts = new Map();
  const colliders = [];
  const add = (material, geometry) => {
    if (!parts.has(material)) parts.set(material, []);
    parts.get(material).push(geometry);
  };
  const block = (x, z, width, depth) =>
    colliders.push({ minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 });

  const simple = [];
  const target = (top, bottom, height, x, z) =>
    simple.push(new THREE.CylinderGeometry(top, bottom, height, 8).translate(x, height / 2, z));

  const { lamps = LAMPS, bins = BINS, trees = TREES } = layout;
  addGround(add, layout);
  addWalls(add, block, layout);
  for (const [x, side] of lamps) {
    const z = side * (layout.road + 0.5);
    addLamp(add, x, side, z);
    block(x, z, 0.2, 0.2);
    target(0.06, 0.1, 4.6, x, z);
  }
  for (const [x, z] of bins) {
    addBin(add, x, z);
    block(x, z, 0.6, 0.6);
    target(0.3, 0.3, 1.02, x, z);
  }
  const random = createRandom(61);
  for (const [x, z] of trees) {
    addTree(add, random, x, z);
    block(x, z, 0.4, 0.4);
    target(0.08, 0.17, 3.6, x, z);
  }
  const geometries = new Map([...parts].map(([name, list]) => [name, mergeGeometries(list)]));
  const targets = [...['road', 'kerb', 'paving', 'grass', 'wall'].map((name) => geometries.get(name)), mergeGeometries(simple)];
  return { geometries, colliders, targets };
}

function roadMarks(halfLength) {
  const marks = [];
  for (let x = -21; x <= halfLength; x += DASH.step) {
    if (Math.abs(x - CROSSING.x) > (CROSSING.length + DASH.length) / 2) {
      marks.push({ x, z: 0, width: DASH.length, depth: DASH.width });
    }
  }
  for (let z = -3; z <= 3; z++) marks.push({ x: CROSSING.x, z, width: CROSSING.length, depth: 0.5 });
  return marks;
}

/** Ajoute à une matière les nuances à grande échelle, puis le code propre à la surface. */
export function withVariation(material, variation, extra = '', uniforms = {}) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { variationMap: { value: variation } }, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStreet;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStreet = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vStreet;
        uniform sampler2D variationMap;
        ${Object.keys(uniforms).map((name) => `uniform sampler2D ${name};`).join('\n')}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec2 large = texture2D(variationMap, (vStreet.xz + vStreet.y) / 17.0).rg;
        diffuseColor.rgb *= 0.8 + 0.4 * large.r;
        ${extra}`);
  };
  // Three.js partage les shaders identiques : chaque variante doit avoir sa propre clé.
  material.customProgramCacheKey = () => `street-${extra}`;
  return material;
}

function createMaterials(layout, anisotropy) {
  const surface = (name, size, options) =>
    new THREE.MeshStandardMaterial({ ...createSurfaceMaps(name, size, anisotropy), ...options });
  const variation = createVariationMap();
  const roadWidth = (layout.road - GUTTER) * 2;
  const wear = createRoadWear(layout.halfLength * 2, roadWidth, roadMarks(layout.halfLength), anisotropy);
  const leaves = new THREE.MeshStandardMaterial({
    map: createLeavesTexture(), roughness: 0.85, side: THREE.DoubleSide, alphaTest: 0.4, envMapIntensity: 0.6,
  });
  leaves.onBeforeCompile = (shader) => {
    // Les deux faces d'une feuille gardent la même normale, sinon la moitié du feuillage est noire.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
  };
  return {
    road: withVariation(surface('asphalt', 1024), variation, `
        vec3 wear = texture2D(wearMap, vStreet.xz / vec2(${(layout.halfLength * 2).toFixed(2)}, ${roadWidth.toFixed(2)}) + 0.5).rgb;
        float grit = diffuseColor.g;
        diffuseColor.rgb *= wear.g * 2.0;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), wear.b * 0.85);
        float paint = wear.r * smoothstep(0.02, 0.07, grit + large.g * 0.07) * (1.0 - wear.b);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.5, 0.47) * (0.75 + 2.5 * grit), paint * 0.92);
        roughnessFactor = mix(roughnessFactor, 0.6, max(paint, wear.b));`, { wearMap: { value: wear } }),
    paving: withVariation(surface('paving', 1024), variation),
    grass: withVariation(surface('grass', 1024), variation, `
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.12, 0.95), smoothstep(0.5, 0.9, large.g));`),
    wall: withVariation(surface('wall', 1024), variation),
    kerb: withVariation(surface('kerb', 512), variation),
    bark: surface('bark', 512),
    iron: surface('iron', 512, { metalness: 0.5 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x3b4144, roughness: 0.42, metalness: 0.55 }),
    lens: new THREE.MeshStandardMaterial({ color: 0xd9dcd6, roughness: 0.2, userData: { glow: 0xffdca8 } }),
    leaves,
  };
}

/** Touffes d'herbe au pied des murs, des arbres et le long du trottoir. Décor seul : ni ombre portée, ni collision. */
function createTufts({ halfLength, halfWidth, sidewalk, houses, house, trees = TREES, paved = [] }) {
  const random = createRandom(29);
  const spots = [];
  const spread = (value) => (random() - 0.5) * value;
  const inHouse = (x, z) => houses.some((h) =>
    Math.abs(x - h.x) < house.width / 2 + 0.05 && Math.abs(z - h.side * house.z) < house.depth / 2 + 0.05);
  const onPath = (x, z) => Math.abs(z) < house.z && houses.some((h) => Math.abs(x - h.x) < 1);
  const onPaving = (x, z) => paved.some((p) => x > p.minX && x < p.maxX && z > p.minZ && z < p.maxZ);
  const add = (x, z, size) => {
    if (Math.abs(z) > sidewalk + 0.08 && !onPaving(x, z) && !inHouse(x, z) && !onPath(x, z) && !inWasteZone(x, z)) spots.push([x, z, size]);
  };
  for (const side of [-1, 1]) {
    for (let n = 0; n < 420; n++) add(spread(halfLength * 2), side * (halfWidth - 0.05 - random() ** 2 * 0.5), 1.25);
    for (let n = 0; n < 260; n++) add(spread(halfLength * 2), side * (sidewalk + 0.1 + random() * 0.12), 0.7);
    for (let n = 0; n < 700; n++) add(spread(halfLength * 2), side * (sidewalk + random() * (halfWidth - sidewalk)), 0.75);
    for (let n = 0; n < 110; n++) add(side * (halfLength - 0.05 - random() ** 2 * 0.4), spread(halfWidth * 2), 1.25);
  }
  for (const h of houses) {
    for (let n = 0; n < 110; n++) {
      const along = spread(2);
      const out = 0.07 + random() ** 2 * 0.25;
      const flank = n % 2 ? 1 : -1;
      if (n % 4 < 2) add(h.x + flank * (house.width / 2 + out), h.side * house.z + along * (house.depth / 2), 1);
      else add(h.x + along * (house.width / 2), h.side * house.z + flank * (house.depth / 2 + out), 1);
    }
  }
  for (const [x, z] of trees) {
    for (let n = 0; n < 26; n++) {
      const angle = random() * Math.PI * 2;
      const distance = 0.24 + random() * 0.3;
      add(x + Math.cos(angle) * distance, z + Math.sin(angle) * distance, 1.1);
    }
  }

  return createTuftMesh(spots, random);
}

/** `spots` : [x, z, taille] de chaque touffe, sur un sol à la hauteur `ground`. */
export function createTuftMesh(spots, random, ground = KERB_HEIGHT / 2) {
  const cards = [0, Math.PI / 3, (2 * Math.PI) / 3].map((angle) => new THREE.PlaneGeometry(0.26, 0.17).translate(0, 0.08, 0).rotateY(angle));
  const geometry = mergeGeometries(cards);
  // Éclairées comme le sol, pour se fondre dans la pelouse.
  for (let i = 0; i < geometry.attributes.normal.count; i++) geometry.attributes.normal.setXYZ(i, 0, 1, 0);
  const material = new THREE.MeshStandardMaterial({ map: createTuftTexture(), alphaTest: 0.4, roughness: 0.95 });
  material.side = THREE.DoubleSide;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
  };
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const transform = new THREE.Object3D();
  spots.forEach(([x, z, size], index) => {
    transform.position.set(x, ground, z);
    transform.rotation.y = random() * Math.PI;
    transform.scale.setScalar(size * (0.7 + random() * 0.6));
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
  });
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Ajoute la rue à la scène.
 * `meshes` : surfaces visées par les outils, pas toutes affichées (voir `buildStreet`).
 * `materials` : matières d'une rue déjà créée, pour partager leurs textures.
 */
export function createStreet(scene, layout, anisotropy, materials = createMaterials(layout, anisotropy)) {
  const { geometries, colliders, targets } = buildStreet(layout);
  for (const [name, geometry] of geometries) {
    const mesh = new THREE.Mesh(geometry, materials[name]);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
  }
  scene.add(createTufts(layout));
  const meshes = targets.map((geometry) => new THREE.Mesh(geometry));
  return { meshes, colliders, materials };
}

/** Ciel nuageux, qui éclaire aussi les reflets, et soleil voilé. `city` : scène dont on réutilise l'image du ciel. */
export function createDaylight(scene, city) {
  const sky = city?.background ?? createSkyTexture(HORIZON);
  scene.background = sky;
  scene.environment = sky;
  scene.environmentIntensity = 0.55;
  scene.fog = new THREE.Fog(HORIZON, 30, 340);
  scene.add(new THREE.HemisphereLight(0xdfe6ec, 0x6d6a64, 1.15));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.5);
  sun.name = 'sun';
  sun.position.set(-14, 26, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 28, bottom: -28, near: 1, far: 70 });
  sun.shadow.normalBias = 0.05;
  scene.add(sun);
}
