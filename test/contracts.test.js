import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { LITTER_PAY, STAIN_PAY } from '../src/balance.js';
import { BONUSES } from '../src/contracts/bonuses.js';
import { CONTRACTS, findContract, isUnlocked, missingRequirements } from '../src/contracts/index.js';
import { Job } from '../src/contracts/job.js';
import { contractPay } from '../src/contracts/pay.js';
import { TASKS, loadTasks } from '../src/contracts/tasks/index.js';
import { HOUSES } from '../src/houses.js';
import { LITTER_TYPES, Litter, MAX_ITEMS } from '../src/litter.js';
import { Progress } from '../src/progress.js';
import { STAIN_TYPES } from '../src/stains.js';
import { buildStreet } from '../src/street.js';
import { HALF_LENGTH, HALF_WIDTH, HOUSE, STREET_LAYOUT } from '../src/world.js';

// Chacun s'ouvre en terminant le précédent. Les autres contrats peuvent changer sans toucher à ces tests.
const CHAIN = ['facile', 'moyen', 'difficile'].map(findContract);
const [easy, medium, hard] = CHAIN;

// Tout ce qui bloque le joueur : rue, maisons et zones de déchets.
const world = { colliders: buildStreet(STREET_LAYOUT).colliders, meshes: [] };
new Litter(new THREE.Scene(), world, new THREE.MeshStandardMaterial());
for (const { x, side } of HOUSES) {
  const z = side * HOUSE.z;
  world.colliders.push({ minX: x - HOUSE.width / 2, maxX: x + HOUSE.width / 2, minZ: z - HOUSE.depth / 2, maxZ: z + HOUSE.depth / 2 });
}
const obstacleNear = (x, z, margin) =>
  world.colliders.some((b) => x > b.minX - margin && x < b.maxX + margin && z > b.minZ - margin && z < b.maxZ + margin);

for (const { id, tasks: { stains = [], litter = [] }, hidingSpots = [] } of CONTRACTS) {
  test(`contrat ${id} : les cachettes sont accessibles, loin des détritus et des taches`, () => {
    for (const [x, z] of hidingSpots) {
      assert.ok(Math.abs(x) < HALF_LENGTH - 0.5 && Math.abs(z) < HALF_WIDTH - 0.5, `${x} ${z}`);
      assert.ok(!obstacleNear(x, z, 0.3), `${x} ${z}`);
      for (const [type, otherX, otherZ] of litter) assert.ok(Math.hypot(x - otherX, z - otherZ) > 1.2, `${x} ${z} et ${type}`);
      for (const { floor, position, size } of stains) {
        if (floor) assert.ok(Math.hypot(x - position[0], z - position[2]) > size / 2, `${x} ${z} sur une tache`);
      }
    }
  });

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

test('les identifiants sont uniques et la paie monte dans la liste', () => {
  assert.equal(new Set(CONTRACTS.map(({ id }) => id)).size, CONTRACTS.length);
  const pays = CONTRACTS.map(contractPay);
  assert.deepEqual(pays, pays.toSorted((a, b) => a - b));
});

test('chaque montant est un nombre entier d’euros, pour chaque sorte existante', () => {
  assert.deepEqual(Object.keys(STAIN_PAY).sort(), Object.keys(STAIN_TYPES).sort());
  assert.deepEqual(Object.keys(LITTER_PAY).sort(), Object.keys(LITTER_TYPES).sort());
  for (const amount of [...Object.values(STAIN_PAY), ...Object.values(LITTER_PAY), ...CONTRACTS.map(({ bonus }) => bonus)]) {
    assert.ok(Number.isSafeInteger(amount) && amount >= 0, String(amount));
  }
});

test('terminer un contrat ouvre le suivant', () => {
  const progress = new Progress(null);
  assert.deepEqual(CHAIN.map((contract) => isUnlocked(contract, progress)), [true, false, false]);
  assert.equal(missingRequirements(hard, progress).length, 1);
  assert.ok(missingRequirements(hard, progress)[0].includes(medium.title));
  progress.completeContract(easy.id, 0);
  assert.deepEqual(CHAIN.map((contract) => isUnlocked(contract, progress)), [true, true, false]);
  assert.deepEqual(missingRequirements(medium, progress), []);
});

test('un contrat fini verse exactement la paie annoncée, une prime comprise', () => {
  const plain = { ...easy, wishes: [] }; // Sans pourboire : voir tips.test.js.
  const progress = new Progress(null);
  const gains = [];
  const results = [];
  const job = new Job(progress);
  job.onComplete(({ pay }) => gains.push(pay));
  job.onFinish((result) => results.push(result));
  const play = (contract) => {
    job.contract = contract;
    job.reset();
    job.update(2);
    for (const [task, elements] of Object.entries(contract.tasks)) for (const element of elements) job.complete(task, [element]);
    return job.finish();
  };

  const first = play(plain);
  assert.equal(first.total, contractPay(easy));
  assert.equal(progress.money, contractPay(easy));
  assert.equal(gains.reduce((sum, gain) => sum + gain), contractPay(easy) - easy.bonus);
  assert.deepEqual(first.lines.map(({ label }) => label),
    [`${easy.tasks.stains.length} taches nettoyées`, `${easy.tasks.litter.length} détritus jetés`, 'Prime de fin de contrat']);
  assert.deepEqual(results, [first]);
  assert.equal(first.seconds, 2);
  assert.ok(first.unlocked.includes(medium) && !first.unlocked.includes(hard));
  assert.equal(first.thanks, easy.thanks);

  const again = play(plain);
  assert.deepEqual(again.unlocked, []);
  assert.equal(again.thanks, easy.visits[0].thanks);
  assert.equal(progress.money, 2 * first.total);
});

test('une nouvelle sorte de travail est chargée et payée sans changer le reste', (t) => {
  TASKS.repairs = { todo: (n) => `${n} réparations`, done: (n) => `${n} réparations faites`, pay: ({ price }) => price };
  t.after(() => { delete TASKS.repairs; });
  const contract = { id: 'essai', bonus: 10, requires: [], tasks: { repairs: [{ price: 20 }, { price: 30 }] } };
  const loaded = {};
  const system = (task) => ({ task, load: (elements) => { loaded[task] = elements; } });

  assert.throws(() => loadTasks(contract, [{}, system('stains')]), /repairs/);
  loadTasks(contract, [{}, system('stains'), system('repairs')]);
  assert.deepEqual(loaded, { stains: [], repairs: contract.tasks.repairs });

  const progress = new Progress(null);
  const job = new Job(progress);
  job.contract = contract;
  job.complete('repairs', contract.tasks.repairs);
  assert.equal(job.finish().total, 60);
  assert.equal(contractPay(contract), 60);
  assert.equal(progress.money, 60);
});

test('une prime de plus est versée et affichée sans changer le reste', (t) => {
  BONUSES.push(({ log }) => [{ label: 'Pourboire', amount: log.length * 7 }]);
  t.after(() => BONUSES.pop());
  const progress = new Progress(null);
  const job = new Job(progress);
  job.contract = easy;
  job.complete('stains', easy.tasks.stains);
  const { lines, total } = job.finish();
  assert.deepEqual(lines.at(-1), { label: 'Pourboire', amount: 7 });
  assert.equal(progress.money, total);
});
