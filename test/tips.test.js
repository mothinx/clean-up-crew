import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTRACTS } from '../src/contracts/index.js';
import { visitOf } from '../src/contracts/visits.js';
import { BAG_SIZE } from '../src/litter.js';
import { grantedWishes, possibleTips } from '../src/tips/index.js';
import { fewTrips, litterFirst, stainsFirst, stainsLast } from '../src/tips/rules.js';

const stain = (type) => ({ kind: 'stain', type });
const litter = { kind: 'litter', count: 5 };

test('stainsFirst et stainsLast regardent l’ordre des taches, sans compter les détritus', () => {
  const dustFirst = [litter, stain('dust'), litter, stain('dust'), stain('mud')];
  const mixed = [stain('dust'), stain('mud'), stain('dust')];
  assert.equal(stainsFirst('dust')(dustFirst), true);
  assert.equal(stainsFirst('dust')(mixed), false);
  assert.equal(stainsFirst('dust', 'mud')([...mixed, stain('moss')]), true);
  assert.equal(stainsLast('mud')(dustFirst), true);
  assert.equal(stainsLast('dust')(mixed), false);
});

test('litterFirst et fewTrips regardent les sacs vidés', () => {
  assert.equal(litterFirst()([litter, litter, stain('mud')]), true);
  assert.equal(litterFirst()([litter, stain('mud'), litter]), false);
  assert.equal(fewTrips(2)([litter, stain('mud'), litter]), true);
  assert.equal(fewTrips(1)([litter, stain('mud'), litter]), false);
});

test('rien de fait ne vaut aucun pourboire', () => {
  for (const rule of [stainsFirst('dust'), stainsLast('dust'), litterFirst(), fewTrips(3)]) assert.equal(rule([]), false);
});

test('seules les demandes exaucées comptent, et un contrat peut ne pas en avoir', () => {
  const yes = { text: 'oui', tip: 10, granted: () => true };
  const no = { text: 'non', tip: 20, granted: () => false };
  assert.deepEqual(grantedWishes({ wishes: [no, yes] }, []), [yes]);
  assert.equal(possibleTips({ wishes: [no, yes] }), 30);
  assert.deepEqual(grantedWishes({}, []), []);
  assert.equal(possibleTips({}), 0);
});

test('le client change de message à chaque visite, puis garde le dernier', () => {
  const contract = { message: 'a', thanks: 'b', visits: [{ message: 'c', thanks: 'd' }] };
  assert.deepEqual([0, 1, 2, 9].map((times) => visitOf(contract, times).message), ['a', 'c', 'c', 'c']);
  assert.equal(visitOf({ message: 'a', thanks: 'b' }, 4).thanks, 'b');
});

for (const { id, wishes = [], stains, litter } of CONTRACTS) {
  test(`contrat ${id} : chaque demande peut être exaucée, avec le sac de départ`, () => {
    const bags = Array.from({ length: Math.ceil(litter.length / BAG_SIZE) }, () => ({ kind: 'litter' }));
    const types = [...new Set(stains.map(({ type }) => type))];
    // Détritus d'abord, puis chaque type de tache mis en premier ou en dernier.
    const logs = types.flatMap((type) => {
      const chosen = stains.filter((entry) => entry.type === type);
      const others = stains.filter((entry) => entry.type !== type);
      return [[...chosen, ...others], [...others, ...chosen]].map((order) => [...bags, ...order.map((entry) => stain(entry.type))]);
    });
    for (const { text, tip, granted } of wishes) assert.ok(Number.isSafeInteger(tip) && tip > 0 && logs.some(granted), text);
    assert.ok(logs.some((log) => wishes.every(({ granted }) => granted(log))), 'toutes à la fois');
  });
}
