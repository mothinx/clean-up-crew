import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTRACTS } from '../src/contracts/index.js';
import { Job } from '../src/contracts/job.js';
import { contractPay } from '../src/contracts/pay.js';
import { visitOf } from '../src/contracts/visits.js';
import { BAG_SIZE } from '../src/litter.js';
import { Progress } from '../src/progress.js';
import { fewTrips, stainsFirst, stainsLast, taskFirst } from '../src/tips/rules.js';

const stain = (type) => ({ task: 'stains', elements: [{ type }] });
const litter = { task: 'litter', elements: [['can', 0, 0]] };

test('stainsFirst et stainsLast regardent l’ordre des taches, sans compter les détritus', () => {
  const dustFirst = [litter, stain('dust'), litter, stain('dust'), stain('mud')];
  const mixed = [stain('dust'), stain('mud'), stain('dust')];
  assert.equal(stainsFirst('dust')(dustFirst), true);
  assert.equal(stainsFirst('dust')(mixed), false);
  assert.equal(stainsFirst('dust', 'mud')([...mixed, stain('moss')]), true);
  assert.equal(stainsLast('mud')(dustFirst), true);
  assert.equal(stainsLast('dust')(mixed), false);
});

test('taskFirst et fewTrips regardent les sacs vidés', () => {
  assert.equal(taskFirst('litter')([litter, litter, stain('mud')]), true);
  assert.equal(taskFirst('litter')([litter, stain('mud'), litter]), false);
  assert.equal(fewTrips(2)([litter, stain('mud'), litter]), true);
  assert.equal(fewTrips(1)([litter, stain('mud'), litter]), false);
});

test('rien de fait ne vaut aucun pourboire', () => {
  for (const rule of [stainsFirst('dust'), stainsLast('dust'), taskFirst('litter'), fewTrips(3)]) assert.equal(rule([]), false);
});

test('seules les demandes exaucées sont payées, en plus de la paie annoncée', () => {
  const [contract] = CONTRACTS;
  const wishes = [
    { text: 'non', tip: 20, granted: () => false },
    { text: 'oui', tip: 10, granted: () => true },
  ];
  const progress = new Progress(null);
  const job = new Job(progress);
  job.contract = { ...contract, wishes };
  for (const [task, elements] of Object.entries(contract.tasks)) job.complete(task, elements);
  const { lines, total } = job.finish();
  assert.deepEqual(lines.at(-1), { label: '♥ Pourboire : oui', amount: 10 });
  assert.equal(total, contractPay(contract) + 10);
  assert.equal(progress.money, total);
});

test('le client change de message à chaque visite, puis garde le dernier', () => {
  const contract = { message: 'a', thanks: 'b', visits: [{ message: 'c', thanks: 'd' }] };
  assert.deepEqual([0, 1, 2, 9].map((times) => visitOf(contract, times).message), ['a', 'c', 'c', 'c']);
  assert.equal(visitOf({ message: 'a', thanks: 'b' }, 4).thanks, 'b');
});

for (const { id, wishes = [], tasks } of CONTRACTS.filter((contract) => contract.wishes)) {
  test(`contrat ${id} : toutes ses demandes peuvent être exaucées ensemble, avec le sac de départ`, () => {
    const { stains = [], litter: items = [] } = tasks;
    const bags = Array.from({ length: Math.ceil(items.length / BAG_SIZE) }, () => litter);
    // Détritus d'abord, puis chaque type de tache mis en premier ou en dernier.
    const logs = [...new Set(stains.map(({ type }) => type))].flatMap((type) => {
      const chosen = stains.filter((entry) => entry.type === type);
      const others = stains.filter((entry) => entry.type !== type);
      return [[...chosen, ...others], [...others, ...chosen]].map((order) => [...bags, ...order.map((entry) => stain(entry.type))]);
    });
    for (const { text, tip } of wishes) assert.ok(text && Number.isSafeInteger(tip) && tip > 0, text);
    assert.ok(logs.some((log) => wishes.every(({ granted }) => granted(log))));
  });
}
