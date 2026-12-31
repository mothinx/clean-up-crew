import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { CONTRACTS, findContract, isUnlocked, missingContract } from '../src/contracts/index.js';
import { Job } from '../src/contracts/job.js';
import { contractPay } from '../src/contracts/pay.js';
import { HOUSES } from '../src/houses.js';
import { LITTER_TYPES, Litter, MAX_ITEMS } from '../src/litter.js';
import { Progress } from '../src/progress.js';
import { STAIN_TYPES } from '../src/stains.js';
import { buildStreet } from '../src/street.js';
import { HALF_LENGTH, HALF_WIDTH, HOUSE, STREET_LAYOUT } from '../src/world.js';

const [easy, medium, hard] = ['facile', 'moyen', 'difficile'].map(findContract);

// Tout ce qui bloque le joueur : rue, maisons et zones de déchets.
const world = { colliders: buildStreet(STREET_LAYOUT).colliders, meshes: [] };
new Litter(new THREE.Scene(), world, new THREE.MeshStandardMaterial());
for (const { x, side } of HOUSES) {
  const z = side * HOUSE.z;
  world.colliders.push({ minX: x - HOUSE.width / 2, maxX: x + HOUSE.width / 2, minZ: z - HOUSE.depth / 2, maxZ: z + HOUSE.depth / 2 });
}
const obstacleNear = (x, z, margin) =>
  world.colliders.some((b) => x > b.minX - margin && x < b.maxX + margin && z > b.minZ - margin && z < b.maxZ + margin);

for (const { id, stains, litter } of CONTRACTS) {
  test(`contrat ${id} : chaque détritus existe et peut être ramassé`, () => {
    assert.ok(litter.length <= MAX_ITEMS);
    for (const [type, x, z] of litter) {
      assert.ok(type in LITTER_TYPES, type);
      assert.ok(Math.abs(x) < HALF_LENGTH - 0.5 && Math.abs(z) < HALF_WIDTH - 0.5, `${type} ${x} ${z}`);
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
  assert.ok(contractPay(easy) < contractPay(medium) && contractPay(medium) < contractPay(hard));
});

test('terminer un contrat ouvre le suivant', () => {
  const progress = new Progress(null);
  assert.deepEqual([easy, medium, hard].map((contract) => isUnlocked(contract, progress)), [true, false, false]);
  assert.equal(missingContract(hard, progress), medium);
  progress.completeContract(easy.id, 0);
  assert.deepEqual([easy, medium, hard].map((contract) => isUnlocked(contract, progress)), [true, true, false]);
});

test('un contrat fini verse exactement la paie annoncée, une prime comprise', () => {
  const progress = new Progress(null);
  const gains = [];
  const job = new Job({ progress, onGain: (amount) => gains.push(amount) });
  const play = (contract, stains = contract.stains) => {
    job.load(contract);
    job.reset();
    job.update(2);
    for (const { type } of stains) job.stainCleaned({ id: type, type: STAIN_TYPES[type] });
    job.litterThrown(5);
    job.litterThrown(contract.litter.length - 5);
    return job.finish();
  };

  const first = play(easy);
  const tips = first.tips.reduce((sum, { tip }) => sum + tip, 0);
  assert.equal(first.total, contractPay(easy) + tips);
  assert.equal(progress.money, first.total);
  assert.equal(gains.length, easy.stains.length + 2);
  assert.equal(first.stains.count, easy.stains.length);
  assert.equal(first.litter.count, easy.litter.length);
  assert.equal(first.seconds, 2);
  assert.deepEqual(first.unlocked, CONTRACTS.filter(({ after }) => after === easy.id));
  assert.equal(first.thanks, easy.thanks);

  const again = play(easy);
  assert.deepEqual(again.unlocked, []);
  assert.equal(again.thanks, easy.visits[0].thanks);

  // Les feuilles d'abord, comme demandé : le pourboire s'ajoute à la paie annoncée.
  const dustFirst = easy.stains.toSorted((a, b) => (b.type === 'dust') - (a.type === 'dust'));
  const tipped = play(easy, dustFirst);
  assert.ok(tipped.tips.length > first.tips.length);
  assert.equal(tipped.total - first.total, easy.wishes[0].tip);
  assert.equal(progress.money, first.total + again.total + tipped.total);
});
