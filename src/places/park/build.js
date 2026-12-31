import * as THREE from 'three';
import { Kit } from '../../base/kit.js';
import { createRandom } from '../../random.js';
import { addBin, addLamp, addTree, boxAt, createTuftMesh, projectUV } from '../../street.js';
import { createSurfaceMaps } from '../../streetTextures.js';
import { inWasteZone } from '../../wasteZones.js';
import {
  addBandstand, addBench, addFountain, addGate, addObelisk, addPavilion, addPicnicTable, addSeesaw, addSlide, addSwing, addTagWall,
} from './furniture.js';
import { BENCHES, BINS, BOUNDS, LAMPS, PAVILIONS, PICNIC, PLAZA, TREES, WASTE_ZONES, buildGround, buildShape, isLawn } from './plan.js';

const GATE = 4.4;
const HEDGE = 2.3;
/** Mètres par répétition de chaque sol. */
const REPEAT = { grass: 2, gravel: 2.2, sand: 2.2, paving: 2.27 };
const PETALS = [0xc9483f, 0xe0b23a, 0xe9e4d6, 0x8a5a9c, 0xd97a92];

/** Matières du quartier, plus celles qui n'existent qu'ici. */
function createParkMaterials({ street, houses }, anisotropy) {
  const gravel = new THREE.MeshStandardMaterial(createSurfaceMaps('gravel', 512, anisotropy));
  const sand = gravel.clone();
  sand.color.set(0xf0dcb4);
  const { map, normalMap, roughnessMap } = street.grass;
  const window = new THREE.MeshStandardMaterial({ color: 0x46545b, roughness: 0.08, metalness: 0.4 });
  window.userData.glow = 0xffd9a0;
  return {
    ...houses, ...street, gravel, sand, window,
    hedge: new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, color: 0xb9cf8c }),
    soil: new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, color: 0x5b4636 }),
    water: new THREE.MeshStandardMaterial({ color: 0x2c4a50, roughness: 0.07, metalness: 0.25 }),
    fall: new THREE.MeshStandardMaterial({
      color: 0xe8f2f5, roughness: 0.2, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide,
    }),
  };
}

/** Haie taillée tout autour, sur un muret, avec des feuilles qui dépassent. */
function addHedge(add, random) {
  const { halfLength: L, halfWidth: W } = BOUNDS;
  const run = (x, z, width, depth) => {
    add('hedge', projectUV(boxAt(width, HEDGE, depth, x, HEDGE / 2, z), 1.6));
    const [along, inward] = width > depth ? [width, [0, -Math.sign(z)]] : [depth, [-Math.sign(x), 0]];
    add('kerb', projectUV(boxAt(width + 0.06, 0.3, depth + 0.06, x, 0.15, z), 1));
    for (let n = 0; n < along * 14; n++) {
      const at = (random() - 0.5) * (along - 0.4);
      const up = random();
      const onTop = up > 0.62;
      const y = onTop ? HEDGE + 0.02 : 0.5 + (up / 0.62) * (HEDGE - 0.6);
      const out = onTop ? (random() - 0.5) * 0.6 : 0.36;
      const card = new THREE.PlaneGeometry(0.5, 0.5);
      card.rotateZ(random() * 6).rotateX(onTop ? -1.2 : (random() - 0.5) * 0.9).rotateY(Math.atan2(inward[0], inward[1]) + (random() - 0.5) * 0.9);
      card.translate(x + inward[0] * out + (inward[0] ? 0 : at), y, z + inward[1] * out + (inward[1] ? 0 : at));
      const { normal } = card.attributes;
      for (let i = 0; i < 4; i++) normal.setXYZ(i, inward[0] * 0.6, 0.8, inward[1] * 0.6);
      add('leaves', card);
    }
  };
  for (const side of [-1, 1]) run(0, side * (W + 0.4), L * 2 + 1.6, 0.8);
  run(L + 0.4, 0, 0.8, W * 2);
  const half = W - GATE / 2 - 0.7;
  for (const side of [-1, 1]) run(-L - 0.4, side * (W - half / 2), 0.8, half);
}

/** Quatre massifs de fleurs autour de la place, entre les allées. */
function addFlowerBeds(add, kit, spots, random) {
  const [inner, outer] = [PLAZA.radius + 0.35, PLAZA.radius + 1.3];
  for (let quarter = 0; quarter < 4; quarter++) {
    const [from, length] = [(quarter * Math.PI) / 2 + 0.42, Math.PI / 2 - 0.84];
    const bed = new THREE.RingGeometry(inner, outer, 16, 1, from, length).rotateX(-Math.PI / 2);
    add('soil', projectUV(bed.translate(0, 0.075, 0), 2));
    for (let n = 0; n < 95; n++) {
      const angle = from + 0.03 + random() * (length - 0.06);
      const radius = inner + 0.12 + random() * (outer - inner - 0.24);
      const [x, z] = [Math.cos(angle) * radius, -Math.sin(angle) * radius];
      if (n % 2) spots.push([x, z, 0.9]);
      const height = 0.09 + random() * 0.1;
      kit.add('paint', new THREE.CylinderGeometry(0.006, 0.008, height, 3, 1, true), { at: [x, 0.07 + height / 2, z], color: 0x5d7440 });
      const flower = new THREE.ConeGeometry(0.05 + random() * 0.03, 0.05, 6).rotateX(Math.PI);
      kit.add('paint', flower, { at: [x, 0.08 + height, z], turn: [random() * 0.6 - 0.3, random() * 3, random() * 0.6 - 0.3], color: PETALS[(quarter + (random() < 0.25 ? 1 : 0)) % PETALS.length] });
    }
  }
}

/** Touffes d'herbe et feuillage des massifs. */
function addLawn(spots, random) {
  const { halfLength: L, halfWidth: W } = BOUNDS;
  const add = (x, z, size) => {
    if (isLawn(x, z) && !inWasteZone(x, z, WASTE_ZONES)) spots.push([x, z, size]);
  };
  const spread = (half) => (random() - 0.5) * 2 * half;
  for (let n = 0; n < 2600; n++) add(spread(L), spread(W), 0.8);
  for (const side of [-1, 1]) {
    for (let n = 0; n < 260; n++) add(spread(L), side * (W - random() ** 2 * 0.5), 1.25);
    for (let n = 0; n < 200; n++) add(side * (L - random() ** 2 * 0.5), spread(W), 1.25);
  }
  for (const [x, z] of TREES) {
    for (let n = 0; n < 24; n++) {
      const angle = random() * Math.PI * 2;
      const distance = 0.24 + random() * 0.3;
      add(x + Math.cos(angle) * distance, z + Math.sin(angle) * distance, 1.1);
    }
  }
}

export function buildPark(scene, { anisotropy, materials }) {
  const own = createParkMaterials(materials, anisotropy);
  const random = createRandom(83);
  const kit = new Kit();
  const add = (material, geometry) => kit.add(material, geometry);

  for (const [name, geometry] of Object.entries(buildGround())) add(name, projectUV(geometry, REPEAT[name]));
  addHedge(add, random);
  addGate(kit, -BOUNDS.halfLength - 0.35, GATE);
  const spots = [];
  addFlowerBeds(add, kit, spots, random);
  addLawn(spots, random);
  for (const pavilion of Object.values(PAVILIONS)) addPavilion(kit, pavilion);
  addTagWall(kit);
  addObelisk(kit);
  addFountain(kit);
  addBandstand(kit);
  for (const { x, z, side } of LAMPS) addLamp(add, x, side, z);
  for (const [x, z] of BINS) addBin(add, x, z);
  for (const [x, z] of TREES) addTree(add, random, x, z);
  for (const bench of BENCHES) addBench(kit, bench);
  for (const table of PICNIC) addPicnicTable(kit, table);
  addSwing(kit);
  addSlide(kit);
  addSeesaw(kit);

  scene.add(kit.build(own), createTuftMesh(spots, random));
  scene.updateMatrixWorld(true);
  scene.traverse((object) => { object.matrixAutoUpdate = false; });

  const { targets, colliders } = buildShape();
  return { meshes: targets.map((geometry) => new THREE.Mesh(geometry)), colliders };
}
