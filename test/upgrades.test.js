import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UPGRADES, effectText } from '../src/upgrades/catalogue.js';
import { Equipment, levelOf, missingUpgrades } from '../src/upgrades/equipment.js';
import { obstacle, obstacleText } from '../src/upgrades/toughStains.js';
import { TOOLS } from '../src/tools/index.js';

const washer = TOOLS.find(({ id }) => id === 'washer');

test('chaque upgrade a un identifiant unique, des textes, et des niveaux de plus en plus chers et forts', () => {
  assert.equal(new Set(UPGRADES.map(({ id }) => id)).size, UPGRADES.length);
  for (const { id, tool, name, levels } of UPGRADES) {
    assert.ok(name.length > 0 && name.length < 22 && levels.length > 0, id);
    assert.ok(tool === null || TOOLS.some((known) => known.id === tool), id);
    levels.forEach((level, i) => {
      assert.ok(level.name && level.description && effectText(level) && Number.isInteger(level.price) && level.price > 0, id);
      if (i === 0) return;
      assert.ok(level.price > levels[i - 1].price, id);
      for (const key of Object.keys(level.effect)) assert.ok(level.effect[key] > levels[i - 1].effect[key], `${id} ${key}`);
    });
  }
});

test('sans achat, les outils et le sac gardent leurs réglages', () => {
  const equipment = new Equipment(TOOLS);
  for (const tool of TOOLS) {
    const { rate, slowRate, radius, reach, particles, name } = equipment.tool(tool.id);
    assert.deepEqual({ rate, slowRate, radius, reach, particles, name }, {
      rate: tool.rate, slowRate: tool.slowRate, radius: tool.radius, reach: tool.reach, particles: tool.particles, name: tool.name,
    });
  }
  assert.equal(equipment.bagSize(5), 5);
});

test('un achat prend effet tout de suite, seulement sur son outil', () => {
  const owned = {};
  const equipment = new Equipment(TOOLS, (id) => owned[id] ?? 0);
  owned.washer = 1;
  owned.bag = 2;
  const better = equipment.tool('washer');
  assert.ok(better.rate > washer.rate && better.radius > washer.radius && better.reach > washer.reach);
  assert.equal(equipment.tool('mop').rate, TOOLS.find(({ id }) => id === 'mop').rate);
  assert.equal(equipment.bagSize(5), 12);
});

test('un niveau absent, abîmé ou trop grand ne casse rien', () => {
  const [upgrade] = UPGRADES;
  const read = (value) => levelOf(() => value, upgrade);
  assert.deepEqual([undefined, null, 'x', -2, 0, 1.7, 99].map(read), [0, 0, 0, 0, 0, 1, upgrade.levels.length]);
});

test('une tache tenace exige son outil au bon niveau, une tache normale rien', () => {
  const owned = {};
  const equipment = new Equipment(TOOLS, (id) => owned[id] ?? 0);
  const moss = { name: 'Mousse tenace', type: { tool: 'washer' }, level: 2 };
  const check = (stain, id) => obstacle(stain, equipment.tool(id), equipment);

  assert.equal(check({ ...moss, level: 0 }, 'mop'), null);
  owned.washer = 1;
  assert.equal(check(moss, 'washer').level, 2);
  assert.match(obstacleText(moss, check(moss, 'washer')), /Pompe renforcée.*niveau 2.*magasin/);
  owned.washer = 2;
  assert.equal(check(moss, 'washer'), null);
  assert.match(obstacleText(moss, check(moss, 'mop')), /ne part qu’avec/);
});

test('un contrat annonce le plus haut niveau qui manque pour chaque outil', () => {
  const needs = [{ tool: 'washer', level: 1 }, { tool: 'washer', level: 2 }, { tool: 'mop', level: 1 }, { tool: 'broom' }];
  const missing = (levels) => missingUpgrades(needs, (id) => levels[id]).map(({ upgrade, level }) => [upgrade.id, level]);
  assert.deepEqual(missing({}), [['washer', 2], ['mop', 1]]);
  assert.deepEqual(missing({ washer: 2, mop: 3 }), []);
});
