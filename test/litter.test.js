import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { CONTRACTS } from '../src/contracts/index.js';
import { BAG_SIZE, LITTER_TYPES, Litter } from '../src/litter.js';
import { LITTER_MODELS } from '../src/litterModels.js';
import { findTarget, isBlocked } from '../src/litterRules.js';
import { PLACES } from '../src/places/index.js';
import { ZONES, inWasteZone } from '../src/wasteZones.js';
import { HALF_LENGTH, HOUSE } from '../src/world.js';

const wall = { minX: 1, maxX: 2, minZ: -1, maxZ: 1 };

function createGame() {
  const litter = new Litter(new THREE.MeshStandardMaterial());
  const enter = (place) => {
    const world = { ...place, scene: new THREE.Scene(), colliders: [], meshes: [] };
    litter.enter(world);
    return world;
  };
  const world = enter(PLACES[0]);
  litter.load(CONTRACTS[1].tasks.litter);
  const camera = new THREE.PerspectiveCamera();
  const lookAt = (position, dx, dz) => {
    camera.position.set(position.x + dx, 1.65, position.z + dz);
    camera.lookAt(position);
  };
  return { world, litter, camera, lookAt, enter };
}

test('un mur cache ce qui est derrière lui, pas ce qui est devant ou à côté', () => {
  assert.equal(isBlocked({ x: 0, z: 0 }, { x: 3, z: 0 }, [wall]), true);
  assert.equal(isBlocked({ x: 0, z: 0 }, { x: 0.9, z: 0 }, [wall]), false);
  assert.equal(isBlocked({ x: 0, z: 2 }, { x: 3, z: 2 }, [wall]), false);
});

test('la cible est la plus proche du centre de l’écran, à portée et visible', () => {
  const at = (x, z) => ({ position: { x, y: 0, z }, radius: 0.5 });
  const eye = { x: 0, y: 0, z: 0 };
  const forward = { x: 1, y: 0, z: 0 };
  const [centered, side, far, behind] = [at(2.5, 0.1), at(2.5, 0.4), at(9, 0), at(-1, 0)];
  assert.equal(findTarget(eye, forward, [side, far, behind, centered], 3, []), centered);
  assert.equal(findTarget(eye, forward, [far, behind], 3, []), null);
  assert.equal(findTarget(eye, forward, [centered], 3, [wall]), null);
});

test('chaque type de détritus a un nom et un modèle', () => {
  assert.deepEqual(Object.keys(LITTER_TYPES).sort(), Object.keys(LITTER_MODELS).sort());
});

test('changer de contrat remplace les détritus et vide le sac', () => {
  const { litter, camera, lookAt } = createGame();
  lookAt(litter.items[0].position, 0.8, 0);
  litter.interact(camera);
  for (const contract of [...CONTRACTS, ...CONTRACTS]) {
    litter.load(contract.tasks.litter);
    assert.equal(litter.left, contract.tasks.litter.length);
    assert.equal(litter.onGround.length, contract.tasks.litter.length);
    assert.equal(litter.bag.length, 0);
    assert.equal(litter.mesh.instanceCount, contract.tasks.litter.length);
  }
});

test('changer de lieu change les bacs, et revenir retrouve les premiers', () => {
  const { world, litter, enter } = createGame();
  const { bins } = litter;
  const other = enter({ wasteZones: [{ x: 3, z: 4, angle: 0 }], groundHeight: () => 2 });
  litter.load([['can', 1, 1]]);
  assert.equal(litter.bins.length, 3);
  assert.equal(litter.items[0].ground.y, 2);
  assert.equal(litter.mesh.parent, other.scene);
  assert.equal(other.colliders.length, 1);
  litter.enter(world);
  assert.equal(litter.bins, bins);
  assert.equal(litter.mesh.parent, world.scene);
  assert.equal(world.colliders.length, PLACES[0].wasteZones.length);
});

test('ramasser remplit le sac, un sac plein refuse, jeter le vide', () => {
  const { litter, camera, lookAt } = createGame();
  const [bin] = litter.bins;
  const throwAway = () => {
    lookAt(bin.position, 1.5, 0); // La première zone s'ouvre vers +X.
    return litter.interact(camera);
  };
  const pick = (item) => {
    lookAt(item.position, 0.8, 0);
    return litter.interact(camera);
  };

  assert.equal(throwAway(), null); // Sac vide
  for (let i = 0; i < BAG_SIZE; i++) assert.equal(pick(litter.items[i]), 'pick');
  assert.equal(litter.left, litter.total); // Ramassé ne veut pas dire jeté.
  assert.equal(pick(litter.items[BAG_SIZE]), null);
  assert.equal(litter.aim(camera).action, 'full');

  assert.equal(throwAway(), 'throw');
  assert.equal(litter.bag.length, 0);
  assert.equal(litter.left, litter.total - BAG_SIZE);

  litter.reset();
  assert.equal(litter.left, litter.total);
  assert.equal(litter.onGround.length, litter.total);
});

test('les ombres sont recalculées une fois le détritus rangé dans le sac', () => {
  const { litter, camera, lookAt } = createGame();
  lookAt(litter.items[0].position, 0.8, 0);
  litter.interact(camera);
  assert.equal(litter.update(0.1), false);
  assert.equal(litter.update(0.5), true);
  assert.equal(litter.update(0.1), false);
});

test('les zones de déchets sont adossées à un mur et leur dalle est repérée', () => {
  for (const { x, z, angle } of ZONES) {
    assert.ok(Math.abs(x) === HALF_LENGTH || x === 14 - HOUSE.width / 2, `zone à x = ${x}`);
    assert.equal(inWasteZone(x + Math.sin(angle), z + Math.cos(angle)), true);
    assert.equal(inWasteZone(x + Math.sin(angle) * 2.5, z), false);
    assert.equal(inWasteZone(x + Math.sin(angle), z + 2.5), false);
  }
});
