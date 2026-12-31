import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { CONTRACTS } from '../src/contracts/index.js';
import { PLACES, placeOf } from '../src/places/index.js';
import { buildStreet } from '../src/street.js';
import { HALF_LENGTH, HALF_WIDTH, STREET_LAYOUT, groundHeight } from '../src/world.js';

const STAINS = CONTRACTS.filter((contract) => placeOf(contract) === PLACES[0]).flatMap(({ tasks }) => tasks.stains ?? []);
const { geometries, colliders, targets } = buildStreet(STREET_LAYOUT);
const material = new THREE.MeshBasicMaterial();
const visible = [...geometries].filter(([name]) => name !== 'leaves').map(([, geometry]) => new THREE.Mesh(geometry, material));
const aimed = targets.map((geometry) => new THREE.Mesh(geometry, material));

function firstHit(origin, direction, meshes = visible) {
  const [hit] = new THREE.Raycaster(origin, direction, 0, 4).intersectObjects(meshes);
  return hit;
}

test('le sol reste plat et à la bonne hauteur sous chaque tache', () => {
  const down = new THREE.Vector3(0, -1, 0);
  for (const { position: [x, y, z], size } of STAINS.filter((stain) => stain.floor)) {
    for (const dx of [-0.4, 0, 0.4]) {
      for (const dz of [-0.4, 0, 0.4]) {
        const hit = firstHit(new THREE.Vector3(x + dx * size, y + 0.6, z + dz * size), down);
        assert.ok(hit && Math.abs(hit.point.y - y) < 0.01, `tache au sol en ${x}, ${z}`);
      }
    }
  }
});

test('rien ne dépasse du mur d’enceinte devant ses taches', () => {
  const onWall = STAINS.filter(({ floor, position: [x, , z] }) =>
    !floor && (Math.abs(x) === HALF_LENGTH || Math.abs(z) === HALF_WIDTH));
  assert.ok(onWall.length > 0);
  for (const { position: [x, y, z], angle, size } of onWall) {
    const normal = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    for (const across of [-0.49, -0.25, 0, 0.25, 0.49]) {
      const origin = new THREE.Vector3(x + normal.z * across * size, y, z - normal.x * across * size).addScaledVector(normal, 1);
      const hit = firstHit(origin, normal.clone().negate());
      assert.ok(hit && Math.abs(hit.distance - 1) < 0.01, `tache du mur en ${x}, ${z}`);
    }
  }
});

test('la hauteur du sol correspond à groundHeight, jusqu’au pied des murs', () => {
  const down = new THREE.Vector3(0, -1, 0);
  for (const z of [0.6, 3.5, 3.9, 4.05, 4.5, 6.4, 6.6, 12, 18.5]) {
    for (const side of [-1, 1]) {
      const hit = firstHit(new THREE.Vector3(2.3, 1, side * z), down);
      assert.ok(Math.abs(hit.point.y - groundHeight(z)) < 0.01, `z = ${side * z}`);
    }
  }
});

test('le joueur ne peut ni sortir du quartier ni traverser le mobilier', () => {
  const blocked = (x, z) => colliders.some((box) => x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ);
  for (const [x, z] of [[HALF_LENGTH + 0.2, 0], [-HALF_LENGTH - 0.2, 0], [0, HALF_WIDTH + 0.2], [0, -HALF_WIDTH - 0.2],
    [-7, -4.5], [7, 4.5], [-9, 6.1], [-7, -11]]) {
    assert.ok(blocked(x, z), `obstacle en ${x}, ${z}`);
  }
});

test('les outils touchent le mobilier, avec des formes simples', () => {
  const north = new THREE.Vector3(0, 0, 1);
  for (const [x, z] of [[-7, -4.5], [5.2, -6.1], [-7, -11]]) {
    const hit = firstHit(new THREE.Vector3(x, 0.6, z - 1), north, aimed);
    assert.ok(hit && hit.distance > 0.6 && hit.distance < 1, `mobilier en ${x}, ${z}`);
  }
  // Chaque triangle visé est testé à chaque frame : le détail reste dans les maillages affichés.
  const triangles = targets.reduce((total, { index }) => total + index.count / 3, 0);
  assert.ok(triangles < 2000, `${triangles} triangles visés`);
});
