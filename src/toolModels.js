import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRandom } from './random.js';
import { createLabelTexture, createToolTexture } from './toolTextures.js';

const random = createRandom(33);
const YELLOW = 0xf0b014;
const BLACK = 0x24272b;
const STEEL = 0xc3c8cc;
const BRASS = 0xc79a4b;
const HANDLE_LENGTH = 2.8;

function createMaterials() {
  const make = (texture, options) => {
    const map = createToolTexture(texture);
    return new THREE.MeshStandardMaterial({ map, bumpMap: map, vertexColors: true, ...options });
  };
  return {
    plastic: make('plastic', { roughness: 0.42, bumpScale: 0.4 }),
    rubber: make('plastic', { roughness: 0.8, bumpScale: 0.8 }),
    metal: make('metal', { roughness: 0.3, metalness: 0.9, bumpScale: 0.2 }),
    wood: make('wood', { roughness: 0.5, bumpScale: 0.6 }),
    bristles: make('fiber', { roughness: 0.85, bumpScale: 0.5 }),
    cotton: make('fiber', { roughness: 0.7, bumpScale: 2 }),
  };
}

/** Colorie les sommets. `shade(x, y, z)` peut éclaircir ou salir la couleur selon la position. */
function tint(geometry, color, shade = () => 1) {
  const { r, g, b } = new THREE.Color(color);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const light = shade(position.getX(i), position.getY(i), position.getZ(i));
    colors.set([r * light, g * light, b * light], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function scaleUv(geometry, u, v) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  return geometry;
}

/** Pièce tournée autour de l'axe Y. `profile` : paires [hauteur, rayon]. */
const turned = (profile, segments = 20) =>
  new THREE.LatheGeometry(profile.map(([y, radius]) => new THREE.Vector2(radius, y)), segments);

/** Même chose le long de -Z, vers l'avant de l'outil. */
const turnedForward = (profile, segments) => turned(profile, segments).rotateX(-Math.PI / 2);

const tube = (points, radius, segments, sides) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), segments, radius, sides);

/** Silhouette vue de profil (avant, haut) épaissie et arrondie, centrée sur X. */
function profile(points, thickness, bevel) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  shape.splineThru(points.slice(1).concat([points[0]]).map(([x, y]) => new THREE.Vector2(x, y)));
  const depth = thickness - bevel * 2;
  return new THREE.ExtrudeGeometry(shape, {
    depth, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 5,
  }).translate(0, 0, -depth / 2).rotateY(Math.PI / 2);
}

/** Fusionne les pièces d'une même matière : un seul draw call par matière. */
function merged(material, geometries) {
  return new THREE.Mesh(mergeGeometries(geometries.map((g) => (g.index ? g.toNonIndexed() : g))), material);
}

// Construit le long de -Z : la buse est devant, la crosse derrière.
function buildWasher(materials) {
  const group = new THREE.Group();
  const shell = profile([
    [-0.125, 0.02], [-0.08, 0.05], [0.04, 0.052], [0.17, 0.036], [0.215, 0.018],
    [0.21, -0.018], [0.13, -0.034], [0.02, -0.038], [-0.07, -0.04], [-0.12, -0.02],
  ], 0.066, 0.018);
  const grip = profile([
    [-0.1, -0.01], [-0.02, -0.01], [-0.032, -0.07], [-0.052, -0.13], [-0.066, -0.2],
    [-0.125, -0.196], [-0.122, -0.13], [-0.112, -0.07],
  ], 0.048, 0.014);
  group.add(merged(materials.plastic, [
    tint(scaleUv(shell, 5, 5), YELLOW),
    // Bague de réglage de la buse
    tint(turnedForward([[1.0, 0.0215], [1.004, 0.024], [1.028, 0.024], [1.032, 0.0215]]), YELLOW),
  ]));

  const rubber = [
    scaleUv(grip, 6, 6),
    // Dessus antidérapant
    new RoundedBoxGeometry(0.036, 0.014, 0.15, 3, 0.006).translate(0, 0.051, 0),
    // Pontet et gâchette
    tube([[0, -0.035, -0.12], [0, -0.085, -0.115], [0, -0.135, -0.06], [0, -0.165, 0.035]], 0.007, 20, 8),
    new RoundedBoxGeometry(0.018, 0.075, 0.018, 3, 0.007).rotateX(-0.3).translate(0, -0.072, -0.02),
    // Collier, manchon isolant de la lance et porte-buse
    turnedForward([[0.195, 0.027], [0.2, 0.031], [0.24, 0.031], [0.25, 0.024], [0.25, 0.012]]),
    turnedForward([[0.285, 0.012], [0.29, 0.019], [0.5, 0.017], [0.51, 0.012]]),
    turnedForward([[0.93, 0.011], [0.95, 0.02], [1.05, 0.022], [1.075, 0.017], [1.075, 0.006], [1.06, 0]]),
    // Flexible, qui repart vers la machine hors de l'écran
    tube([[0, -0.185, 0.095], [0, -0.26, 0.115], [0.04, -0.42, 0.16], [0.2, -0.62, 0.24], [0.5, -0.8, 0.3]], 0.0135, 36, 10),
  ];
  for (let i = 0; i < 7; i++) rubber.push(new RoundedBoxGeometry(0.038, 0.004, 0.007, 1, 0.0015).translate(0, 0.059, -0.054 + i * 0.018));
  for (let i = 0; i < 8; i++) {
    rubber.push(turnedForward([[0, 0.017], [0.003, 0.0208], [0.009, 0.0208], [0.012, 0.017]], 16).translate(0, 0, -0.305 - i * 0.024));
  }
  group.add(merged(materials.rubber, rubber.map((g) => tint(g, BLACK))));

  const metal = [
    tint(turnedForward([[0.24, 0.011], [0.95, 0.011]], 16), STEEL),
    tint(turnedForward([[0.245, 0.013], [0.247, 0.022], [0.262, 0.022], [0.265, 0.017], [0.285, 0.017], [0.288, 0.011]], 6), BRASS),
    tint(turnedForward([[1.066, 0.0095], [1.082, 0.0085], [1.082, 0.003]], 12), BRASS),
    // Raccord du flexible, sous la poignée
    tint(turned([[-0.225, 0.0145], [-0.222, 0.018], [-0.2, 0.018], [-0.198, 0.013]], 6).rotateX(-0.1).translate(0, 0, 0.076), BRASS),
  ];
  for (const [y, z] of [[0.02, 0.085], [-0.02, 0.06], [0.012, -0.165]]) {
    for (const side of [-1, 1]) {
      metal.push(tint(turned([[0, 0.0055], [0.0015, 0.005], [0.0015, 0]], 10).rotateZ((-side * Math.PI) / 2).translate(side * 0.0325, y, z), 0x5a5f64));
    }
  }
  group.add(merged(materials.metal, metal));

  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.13, 0.049).rotateY(-Math.PI / 2).translate(-0.0335, 0.004, -0.05),
    new THREE.MeshStandardMaterial({ map: createLabelTexture(), roughness: 0.45 }),
  );
  group.add(label);

  const nozzle = new THREE.Object3D();
  nozzle.position.set(0, 0, -1.085);
  group.add(nozzle);
  return { group, nozzle };
}

/**
 * Balai et serpillière partagent la même structure : une tête posée sur la surface (contact à y = 0,
 * normale vers +Y), un manche articulé qui part vers la main, et des fibres qui se couchent.
 */
function buildHandle(joint, meshes) {
  const handle = new THREE.Group();
  handle.position.y = joint;
  handle.add(...meshes);
  return handle;
}

const rod = (from, radius, repeat) =>
  scaleUv(turned([[from, radius], [HANDLE_LENGTH, radius]], 18), 1, repeat);

function buildBroom(materials) {
  const root = 0.115;
  const group = new THREE.Group();
  group.add(merged(materials.wood, [
    tint(new RoundedBoxGeometry(0.5, 0.042, 0.085, 4, 0.014).translate(0, root + 0.021, 0), 0xb03226),
  ]));

  // Chaque touffe s'évase et penche un peu vers l'extérieur ; la pointe est salie.
  const tufts = [];
  for (let row = 0; row < 6; row++) {
    for (let column = 0; column < 34; column++) {
      const x = (column / 33 - 0.5) * 0.47 + (row % 2 ? 0.003 : -0.003);
      const z = (row / 5 - 0.5) * 0.066;
      const length = root * (0.94 + random() * 0.08);
      const tuft = scaleUv(new THREE.CylinderGeometry(0.0045, 0.0085, length, 6, 3).translate(0, -length / 2, 0), 1, 2);
      tuft.rotateX(-z * 5 + (random() - 0.5) * 0.1).rotateZ(x * 0.35 + (random() - 0.5) * 0.12);
      const tone = 0.75 + random() * 0.4;
      tint(tuft, 0xcfa45a, (_x, y) => tone * (y > -0.02 ? 0.55 : y < -root * 0.8 ? 0.72 : 1));
      tufts.push(tuft.translate(x, 0, z));
    }
  }
  const fibers = merged(materials.bristles, tufts);
  group.add(fibers);

  const joint = root + 0.045;
  const handle = buildHandle(joint, [
    merged(materials.wood, [tint(rod(0.09, 0.0145, 5), 0xc58f52)]),
    merged(materials.metal, [
      tint(turned([[-0.012, 0.03], [0.004, 0.03], [0.02, 0.0205], [0.12, 0.0175], [0.122, 0.0145]]), STEEL),
      tint(new THREE.SphereGeometry(0.006, 8, 6).translate(0, 0.075, 0.018), 0x8a8f93),
    ]),
  ]);
  group.add(handle);
  return { group, handle, fibers, root };
}

function buildMop(materials) {
  const root = 0.085;
  const group = new THREE.Group();
  group.add(merged(materials.plastic, [
    tint(turned([[root - 0.03, 0], [root - 0.03, 0.05], [root - 0.022, 0.062], [root + 0.006, 0.062], [root + 0.02, 0.05], [root + 0.04, 0.024], [root + 0.05, 0]], 28), 0x2766a0),
  ]));

  // Franges de coton : elles sortent du plateau, tombent, puis s'étalent en ondulant.
  const strands = [];
  const count = 84;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 * 3 + random() * 0.12;
    const layer = i % 3;
    const reach = 0.17 + layer * 0.035 + random() * 0.05;
    const bend = (random() - 0.5) * 0.7;
    const height = 0.012 + (2 - layer) * 0.011;
    const at = (radius, y, turn) => [Math.cos(angle + turn) * radius, y - root, Math.sin(angle + turn) * radius];
    const strand = tube([
      at(0.03, root - 0.012, 0), at(0.066, root - 0.012, 0), at(0.1, height + 0.022, bend * 0.2),
      at(reach * 0.75, height, bend * 0.5), at(reach, height * 0.9, bend),
    ], 0.0082, 9, 6);
    const tone = 0.8 + random() * 0.25;
    tint(scaleUv(strand, 5, 1), 0xe9e4d6, (x, _y, z) => {
      const tip = Math.max(0, (Math.hypot(x, z) - 0.09) / 0.17);
      return tone * (1 - Math.min(0.55, tip * 0.5));
    });
    strands.push(strand);
  }
  const fibers = merged(materials.cotton, strands);
  group.add(fibers);

  const joint = root + 0.045;
  const handle = buildHandle(joint, [
    merged(materials.plastic, [
      tint(turned([[-0.02, 0.012], [-0.012, 0.024], [0.012, 0.026], [0.03, 0.021], [0.13, 0.0185], [0.135, 0.0135]]), 0x2766a0),
      tint(turned([[0.075, 0.0202], [0.078, 0.0225], [0.092, 0.0225], [0.095, 0.0198]]), YELLOW),
      // Aluminium peint
      tint(rod(0.12, 0.0128, 12), 0xaeb4b8),
    ]),
  ]);
  group.add(handle);
  return { group, handle, fibers, root };
}

/** Modèles des trois outils, dans l'ordre de `TOOLS`. */
export function createToolModels() {
  const materials = createMaterials();
  return { washer: buildWasher(materials), broom: buildBroom(materials), mop: buildMop(materials) };
}
