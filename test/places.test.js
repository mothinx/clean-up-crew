import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { CONTRACTS } from '../src/contracts/index.js';
import { PLACES, placeOf } from '../src/places/index.js';

const material = new THREE.MeshBasicMaterial();
const down = new THREE.Vector3(0, -1, 0);

test('chaque lieu a un identifiant et un nom, et un contrat sans lieu se passe dans le quartier', () => {
  assert.equal(new Set(PLACES.map(({ id }) => id)).size, PLACES.length);
  for (const { name } of PLACES) assert.ok(name);
  assert.equal(placeOf({}).id, 'quartier');
  assert.throws(() => placeOf({ place: 'nulle-part' }), /nulle-part/);
});

for (const place of PLACES) {
  const { id, start, bounds, wasteZones, groundHeight } = place;
  const { targets, colliders } = place.shape();
  const meshes = targets.map((geometry) => new THREE.Mesh(geometry, material));
  const firstHit = (origin, direction) => new THREE.Raycaster(origin, direction, 0, 4).intersectObjects(meshes)[0];
  const blocked = (x, z, margin = 0.4) =>
    colliders.some((b) => x > b.minX - margin && x < b.maxX + margin && z > b.minZ - margin && z < b.maxZ + margin);
  const stains = CONTRACTS.filter((contract) => placeOf(contract) === place).flatMap(({ tasks }) => tasks.stains ?? []);

  test(`lieu ${id} : le joueur démarre à l’intérieur, hors des obstacles, et ne peut pas en sortir`, () => {
    const { halfLength, halfWidth } = bounds;
    assert.ok(Math.abs(start.x) < halfLength && Math.abs(start.z) < halfWidth);
    assert.ok(!blocked(start.x, start.z));
    for (let x = -halfLength; x <= halfLength; x += 0.5) for (const s of [-1, 1]) assert.ok(blocked(x, s * (halfWidth + 0.1)), `sortie en ${x}`);
    for (let z = -halfWidth; z <= halfWidth; z += 0.5) for (const s of [-1, 1]) assert.ok(blocked(s * (halfLength + 0.1), z), `sortie en z = ${z}`);
  });

  test(`lieu ${id} : on peut jeter ses détritus, devant des bacs dégagés`, () => {
    assert.ok(wasteZones.length > 0);
    for (const { x, z, angle } of wasteZones) {
      assert.ok(!blocked(x + Math.sin(angle) * 2, z + Math.cos(angle) * 2), `zone en ${x}, ${z}`);
    }
  });

  test(`lieu ${id} : les formes visées restent simples`, () => {
    // Chaque triangle visé est testé à chaque frame.
    const triangles = targets.reduce((sum, { index, attributes }) => sum + (index ?? attributes.position).count / 3, 0);
    assert.ok(triangles < 2500, `${triangles} triangles`);
  });

  test(`lieu ${id} : chaque tache est à plat sur le sol ou contre une surface`, () => {
    for (const { position: [x, y, z], size, floor, angle } of stains) {
      for (const across of [-0.4, 0, 0.4]) {
        if (floor) {
          for (const along of [-0.4, 0, 0.4]) {
            const [px, pz] = [x + across * size, z + along * size];
            const hit = firstHit(new THREE.Vector3(px, y + 0.8, pz), down);
            assert.ok(hit && Math.abs(hit.point.y - y) < 0.011, `tache au sol en ${x}, ${z}`);
            assert.ok(Math.abs(groundHeight(px, pz) - y) < 0.011, `groundHeight en ${px}, ${pz}`);
          }
        } else {
          const normal = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
          const origin = new THREE.Vector3(x + normal.z * across * size, y, z - normal.x * across * size).addScaledVector(normal, 0.5);
          const hit = firstHit(origin, normal.clone().negate());
          assert.ok(hit && Math.abs(hit.distance - 0.5) < 0.011, `tache sur un mur en ${x}, ${z}`);
        }
      }
    }
  });
}
