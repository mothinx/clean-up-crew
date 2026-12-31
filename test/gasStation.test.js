import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { gasStation } from '../src/contracts/gasStation.js';
import { gasStation as place } from '../src/places/gasStation/index.js';
import { buildStation } from '../src/places/gasStation/scene.js';

const { geometries, colliders } = buildStation();
const material = new THREE.MeshBasicMaterial();
const visible = [...geometries.values()].map((geometry) => new THREE.Mesh(geometry, material));
const stains = gasStation.tasks?.stains ?? gasStation.stains;

// test/places.test.js contrôle les formes simplifiées ; ici, le décor tel qu'il est affiché.
test('aucun détail du décor ne cache une tache de la station', () => {
  for (const { type, position, size, angle = 0, floor } of stains) {
    const normal = floor ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    const right = floor ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(normal.z, 0, -normal.x);
    const up = new THREE.Vector3().crossVectors(normal, right);
    for (const across of [-0.45, 0, 0.45]) {
      for (const along of [-0.45, 0, 0.45]) {
        const origin = new THREE.Vector3(...position).addScaledVector(right, across * size).addScaledVector(up, along * size).addScaledVector(normal, 0.4);
        const [hit] = new THREE.Raycaster(origin, normal.clone().negate(), 0, 1).intersectObjects(visible);
        assert.ok(hit && Math.abs(hit.distance - 0.4) < 0.011, `${type} en ${position}`);
      }
    }
  }
});

test('les promenades des habitants évitent les obstacles', () => {
  for (const walk of place.walks) {
    for (let i = 1; i < walk.length; i++) {
      const [[x0, z0], [x1, z1]] = [walk[i - 1], walk[i]];
      for (let t = 0; t <= 1; t += 0.02) {
        const [x, z] = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
        assert.ok(!colliders.some((b) => x > b.minX - 0.25 && x < b.maxX + 0.25 && z > b.minZ - 0.25 && z < b.maxZ + 0.25), `${x}, ${z}`);
      }
    }
  }
});
