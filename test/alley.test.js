import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { alley } from '../src/contracts/alley.js';
import { EAST, NORTH, PROPS, SOUTH, START, WEST, YARD, ZONES } from '../src/places/alley/plan.js';
import { PROP_MODELS } from '../src/places/alley/props.js';
import { buildAlley } from '../src/places/alley/scene.js';
import { Builder } from '../src/geometry.js';
import { ZONE_SIZE } from '../src/wasteZones.js';

const { builder, colliders, targets } = buildAlley();
const material = new THREE.MeshBasicMaterial();
const visible = builder.materials.map((name) => new THREE.Mesh(builder.merge(name), material));
const aimed = targets.map((geometry) => new THREE.Mesh(geometry, material));
const { stains, litter } = alley.tasks;

/** Distance entre la surface d'une tache et ce que voit le joueur juste devant, en plusieurs points. */
function gaps({ position, size, angle = 0, floor }, meshes) {
  const out = floor ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
  const right = floor ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle));
  const up = floor ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const steps = [-0.49, -0.25, 0, 0.25, 0.49];
  return steps.flatMap((u) => steps.map((v) => {
    const origin = new THREE.Vector3(...position).addScaledVector(right, u * size).addScaledVector(up, v * size).addScaledVector(out, 0.5);
    const [hit] = new THREE.Raycaster(origin, out.clone().negate(), 0, 2).intersectObjects(meshes);
    return hit ? Math.abs(hit.distance - 0.5) : Infinity;
  }));
}

test('ruelle : chaque tache est à plat sur un mur nu ou un sol dégagé, et les outils la visent', () => {
  for (const stain of stains) {
    // Une grille d'évacuation dépasse de 4 mm.
    assert.ok(Math.max(...gaps(stain, visible)) < 0.01, `vue : ${stain.type} ${stain.position}`);
    assert.ok(Math.max(...gaps(stain, aimed)) < 0.01, `visée : ${stain.type} ${stain.position}`);
  }
});

test('ruelle : le joueur atteint chaque détritus, chaque tache et chaque zone depuis le départ', () => {
  const boxes = [...colliders, ...ZONES.map(({ x, z, angle }) => {
    const [w, d] = [ZONE_SIZE.width / 2 - 0.05, 1.15];
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const xs = [-w, w].flatMap((a) => [0, d].map((b) => x + a * cos + b * sin));
    const zs = [-w, w].flatMap((a) => [0, d].map((b) => z - a * sin + b * cos));
    return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
  })];
  // Parcours du sol, case par case, avec la largeur du joueur.
  const step = 0.2;
  const free = (x, z) => x > WEST && x < EAST && z > YARD.north && z < SOUTH
    && !boxes.some((b) => x > b.minX - 0.4 && x < b.maxX + 0.4 && z > b.minZ - 0.4 && z < b.maxZ + 0.4);
  const reached = [];
  const seen = new Set();
  const queue = [[0, 0]];
  while (queue.length) {
    const [i, j] = queue.pop();
    const [x, z] = [START.x + i * step, START.z + j * step];
    if (seen.has(`${i},${j}`) || !free(x, z)) continue;
    seen.add(`${i},${j}`);
    reached.push([x, z]);
    queue.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  const near = (x, z, distance) => reached.some(([px, pz]) => Math.hypot(px - x, pz - z) < distance);
  for (const [type, x, z] of litter) {
    assert.ok(near(x, z, 1.2), `${type} ${x} ${z}`);
    assert.ok(!boxes.some((b) => x > b.minX - 0.1 && x < b.maxX + 0.1 && z > b.minZ - 0.1 && z < b.maxZ + 0.1), `${type} ${x} ${z}`);
  }
  for (const { type, position: [x, , z] } of stains) assert.ok(near(x, z, 1), `${type} ${x} ${z}`);
  for (const { x, z, angle } of ZONES) assert.ok(near(x + Math.sin(angle) * 1.8, z + Math.cos(angle) * 1.8, 0.5), `zone ${x} ${z}`);
});

test('ruelle : chaque objet tient dans son encombrement', () => {
  for (const [name] of PROPS) {
    const { size, build } = PROP_MODELS[name];
    const parts = new Builder();
    build((...piece) => parts.add(...piece));
    const bounds = new THREE.Box3();
    for (const part of parts.materials) bounds.union(new THREE.Box3().setFromBufferAttribute(parts.merge(part).attributes.position));
    const limit = new THREE.Box3(new THREE.Vector3(-size[0] / 2, -0.01, -size[2] / 2), new THREE.Vector3(size[0] / 2, size[1], size[2] / 2)).expandByScalar(0.06);
    assert.ok(limit.containsBox(bounds), `${name} ${JSON.stringify(bounds)}`);
  }
});

test('ruelle : le joueur reste à l’intérieur', () => {
  const inside = (x, z) => colliders.some((b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ);
  for (let x = WEST; x <= EAST; x += 0.25) {
    assert.ok(inside(x, SOUTH + 0.1), `sud ${x}`);
    assert.ok(inside(x, x > YARD.west && x < YARD.east ? YARD.north - 0.1 : NORTH - 0.1), `nord ${x}`);
  }
  for (let z = NORTH; z <= SOUTH; z += 0.25) assert.ok(inside(WEST - 0.1, z) && inside(EAST + 0.1, z), `bouts ${z}`);
});
