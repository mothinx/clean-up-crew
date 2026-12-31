import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { CONTRACTS, isUnlocked, missingContract } from '../src/contracts/index.js';
import { Job } from '../src/contracts/job.js';
import { contractPay } from '../src/contracts/pay.js';
import { LITTER_TYPES, Litter, MAX_ITEMS } from '../src/litter.js';
import { PLACES, placeOf } from '../src/places/index.js';
import { Progress } from '../src/progress.js';
import { STAIN_TYPES } from '../src/stains.js';

const [easy, medium, hard] = CONTRACTS;

// Tout ce qui bloque le joueur dans chaque lieu, zones de déchets comprises.
const obstacles = new Map(PLACES.map((place) => {
  const { colliders } = place.shape();
  new Litter(new THREE.MeshStandardMaterial()).enter({ ...place, scene: new THREE.Scene(), colliders, meshes: [] });
  return [place, colliders];
}));
const near = (colliders) => (x, z, margin) =>
  colliders.some((b) => x > b.minX - margin && x < b.maxX + margin && z > b.minZ - margin && z < b.maxZ + margin);

for (const contract of CONTRACTS) {
  const { id, stains, litter } = contract;
  const place = placeOf(contract);
  const { halfLength, halfWidth } = place.bounds;
  const obstacleNear = near(obstacles.get(place));

  test(`contrat ${id} : chaque détritus existe et peut être ramassé`, () => {
    assert.ok(litter.length <= MAX_ITEMS);
    for (const [type, x, z] of litter) {
      assert.ok(type in LITTER_TYPES, type);
      assert.ok(Math.abs(x) < halfLength - 0.5 && Math.abs(z) < halfWidth - 0.5, `${type} ${x} ${z}`);
      assert.ok(!obstacleNear(x, z, 0.1), `${type} ${x} ${z}`);
    }
  });

  test(`contrat ${id} : les taches existent, ne se couvrent pas et ne sont pas sous un obstacle`, () => {
    stains.forEach(({ type, size, position, floor }, index) => {
      assert.ok(type in STAIN_TYPES, type);
      if (floor) assert.ok(!obstacleNear(position[0], position[2], size * 0.3), `${type} ${position}`);
      for (const other of stains.slice(index + 1)) {
        const distance = Math.hypot(...position.map((value, axis) => value - other.position[axis]));
        assert.ok(distance > (size + other.size) / 2, `${type} ${position} et ${other.type} ${other.position}`);
      }
    });
  });
}

test('les identifiants sont uniques et la paie monte avec la difficulté', () => {
  assert.equal(new Set(CONTRACTS.map(({ id }) => id)).size, CONTRACTS.length);
  assert.deepEqual(CONTRACTS.map(contractPay), [180, 300, 600]);
});

test('terminer un contrat ouvre le suivant', () => {
  const progress = new Progress(null);
  assert.deepEqual(CONTRACTS.map((contract) => isUnlocked(contract, progress)), [true, false, false]);
  assert.equal(missingContract(hard, progress), medium);
  progress.completeContract(easy.id, 0);
  assert.deepEqual(CONTRACTS.map((contract) => isUnlocked(contract, progress)), [true, true, false]);
});

test('un contrat fini verse exactement la paie annoncée, une prime comprise', () => {
  const progress = new Progress(null);
  const gains = [];
  const job = new Job({ progress, onGain: (amount) => gains.push(amount) });
  const play = (contract) => {
    job.load(contract);
    job.reset();
    job.update(2);
    for (const { type } of contract.stains) job.stainCleaned({ type: STAIN_TYPES[type] });
    job.litterThrown(5);
    job.litterThrown(contract.litter.length - 5);
    return job.finish();
  };

  const first = play(easy);
  assert.equal(first.total, contractPay(easy));
  assert.equal(progress.money, contractPay(easy));
  assert.equal(gains.length, easy.stains.length + 2);
  assert.equal(first.stains.count, easy.stains.length);
  assert.equal(first.litter.count, easy.litter.length);
  assert.equal(first.seconds, 2);
  assert.deepEqual(first.unlocked, [medium]);

  const again = play(easy);
  assert.deepEqual(again.unlocked, []);
  assert.equal(again.total, first.total);
  assert.equal(progress.money, 2 * first.total);
});
