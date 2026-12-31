import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Progress, parseProgress } from '../src/progress.js';

function createStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test('la progression est retrouvée après avoir rouvert le jeu', () => {
  const storage = createStorage();
  const progress = new Progress(storage);
  progress.earn(120);
  assert.equal(progress.buyUpgrade('washer-width', 50), true);
  progress.completeContract('facile', 30);
  progress.addFind('canard', 5);

  const reopened = new Progress(storage);
  assert.equal(reopened.money, 105);
  assert.equal(reopened.upgradeLevel('washer-width'), 1);
  assert.equal(reopened.timesCompleted('facile'), 1);
  assert.equal(reopened.timesCompleted('moyen'), 0);
  assert.equal(reopened.timesFound('canard'), 1);
});

test('un achat trop cher ne change rien et ne prévient personne', () => {
  const progress = new Progress(null);
  progress.earn(10);
  let changes = 0;
  const stop = progress.onChange(() => changes++);
  assert.equal(progress.buyUpgrade('bag', 11), false);
  assert.equal(progress.money, 10);
  assert.equal(progress.upgradeLevel('bag'), 0);
  assert.equal(changes, 0);
  assert.equal(progress.buyUpgrade('bag', 10), true);
  assert.equal(changes, 1);
  stop();
  progress.earn(1);
  assert.equal(changes, 1);
});

test('un montant négatif ou à virgule est refusé', () => {
  const progress = new Progress(null);
  for (const amount of [-1, 0.5, NaN]) {
    assert.throws(() => progress.earn(amount), RangeError);
    assert.throws(() => progress.buyUpgrade('bag', amount), RangeError);
    assert.throws(() => progress.completeContract('facile', amount), RangeError);
    assert.throws(() => progress.addFind('canard', amount), RangeError);
  }
  assert.equal(progress.money, 0);
});

test('une sauvegarde abîmée n’empêche pas de jouer', () => {
  for (const text of [null, '', '{', 'null', '3', '[]', '{"money":-5}', '{"money":"9","upgrades":[1],"contracts":null}']) {
    assert.deepEqual(parseProgress(text), { money: 0, upgrades: new Map(), contracts: new Map(), finds: new Map() }, String(text));
  }
  const partial = parseProgress('{"money":7,"upgrades":{"bag":2,"mop":-1,"broom":"x"}}');
  assert.equal(partial.money, 7);
  assert.deepEqual([...partial.upgrades], [['bag', 2]]);
});

test('un navigateur qui bloque le stockage laisse jouer', () => {
  const refuse = () => { throw new Error('bloqué'); };
  const progress = new Progress({ getItem: refuse, setItem: refuse });
  progress.earn(5);
  assert.equal(progress.money, 5);
});
