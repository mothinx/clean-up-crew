import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTRACTS } from '../src/contracts/index.js';
import { contractPay } from '../src/contracts/pay.js';
import { STAIN_TYPES } from '../src/stains.js';
import { TOOLS } from '../src/tools/index.js';
import { UPGRADES } from '../src/upgrades/catalogue.js';
import { EFFECTS, effectText } from '../src/upgrades/effects.js';
import { Equipment, levelOf } from '../src/upgrades/equipment.js';
import { stains } from '../src/contracts/tasks/stains.js';
import { tough } from '../src/contracts/placement.js';
import { Progress } from '../src/progress.js';
import { missingUpgrades, obstacle, obstacleText, upgradeFor } from '../src/upgrades/toughStains.js';

const washer = TOOLS.find(({ id }) => id === 'washer');
const reader = (owned) => (id) => owned[id] ?? 0;

// Ces tests vérifient le catalogue sans citer ses prix ni ses réglages : on peut les changer librement.
test('le catalogue est bien rempli', () => {
  assert.equal(new Set(UPGRADES.map(({ id }) => id)).size, UPGRADES.length);
  for (const { id, tool, name, description, levels } of UPGRADES) {
    assert.ok(name && name.length < 22 && description && levels.length > 0, id);
    assert.ok(tool === null || TOOLS.some((known) => known.id === tool), id);
    for (const level of levels) {
      assert.ok(level.name && level.description && effectText(level), id);
      assert.ok(Number.isSafeInteger(level.price) && level.price > 0, `${id} : prix en euros entiers`);
      for (const effect of Object.keys(level.effect)) assert.ok(effect in EFFECTS, `${id} : effet inconnu ${effect}`);
    }
  }
});

test('chaque tache tenace du jeu a un upgrade qui en vient à bout', () => {
  for (const { type, level } of CONTRACTS.flatMap(({ tasks }) => tasks.stains ?? [])) {
    if (level) assert.ok(upgradeFor(STAIN_TYPES[type].tool, level), `${type} ${level}`);
  }
});

test('sans achat, les outils et le sac gardent leurs réglages', () => {
  const equipment = new Equipment(TOOLS);
  for (const tool of TOOLS) assert.deepEqual(equipment.tool(tool.id), { ...tool, power: 0, width: 1 });
  assert.equal(equipment.stat('bagSize', 5), 5);
});

test('le joueur n’est jamais bloqué : un contrat ouvert dès le début se finit sans achat et paie de quoi en faire un', () => {
  const free = CONTRACTS.filter(({ requires, tasks }) => !requires.length && !tasks.stains?.some(({ level }) => level));
  const cheapest = Math.min(...UPGRADES.map(({ levels }) => levels[0].price));
  assert.ok(free.some((contract) => contractPay(contract) >= cheapest));
});

// Un petit catalogue à part, pour tester les règles et non les réglages du jeu.
const SAMPLE = [
  { id: 'nozzle', tool: 'washer', name: 'Buse', levels: [{ name: 'A', effect: { radius: 2, power: 1 } }, { name: 'B', effect: { radius: 3, power: 2 } }] },
  { id: 'pump', tool: 'washer', name: 'Pompe', levels: [{ name: 'C', effect: { rate: 2, radius: 1.5 } }] },
  { id: 'bag', tool: null, name: 'Sac', levels: [{ name: 'D', effect: { bagSize: 9 } }] },
];

test('un achat prend effet tout de suite et les upgrades d’un même outil se combinent', () => {
  const owned = {};
  const equipment = new Equipment(TOOLS, reader(owned), SAMPLE);
  assert.equal(equipment.tool('washer').radius, washer.radius);
  Object.assign(owned, { nozzle: 1, pump: 1, bag: 1 });
  const better = equipment.tool('washer');
  assert.equal(better.radius, washer.radius * 3);
  assert.equal(better.rate, washer.rate * 2);
  assert.equal(better.slowRate, washer.slowRate * 2);
  assert.equal(better.power, 1);
  assert.equal(equipment.tool('washer'), better); // Pas recalculé à chaque frame.
  assert.equal(equipment.tool('mop').rate, TOOLS.find(({ id }) => id === 'mop').rate);
  assert.equal(equipment.stat('bagSize', 5), 9);
});

test('un niveau absent, abîmé ou trop grand ne casse rien', () => {
  const [upgrade] = SAMPLE;
  assert.deepEqual([undefined, null, 'x', -2, 0, 1.7, 99].map((value) => levelOf(() => value, upgrade)), [0, 0, 0, 0, 0, 1, 2]);
});

test('une tache tenace exige son outil assez puissant, une tache normale rien', () => {
  const owned = {};
  const equipment = new Equipment(TOOLS, reader(owned));
  const moss = { name: 'Mousse tenace', type: { tool: 'washer' }, level: 1 };
  const check = (stain, id) => obstacle(stain, equipment.tool(id), equipment);

  assert.equal(check({ ...moss, level: 0 }, 'mop'), null);
  const { missing } = check(moss, 'washer');
  assert.deepEqual(missing, upgradeFor('washer', 1));
  assert.ok(obstacleText(moss, { missing }).includes(missing.upgrade.levels[missing.level - 1].name));
  owned[missing.upgrade.id] = missing.level;
  assert.equal(check(moss, 'washer'), null);
  assert.match(obstacleText(moss, check(moss, 'mop')), /Ne part qu’avec : Haute pression/);
});

test('un contrat annonce le plus haut niveau qui manque pour chaque outil', () => {
  const needs = [{ tool: 'washer', level: 1 }, { tool: 'washer', level: 2 }, { tool: 'mop', level: 1 }, { tool: 'broom' }];
  const [strong, clean] = [upgradeFor('washer', 2), upgradeFor('mop', 1)];
  assert.deepEqual(missingUpgrades(needs, () => 0), [strong, clean]);
  const elements = [tough(1, { type: 'mud' }), { type: 'dust' }];
  const progress = new Progress(null);
  assert.ok(stains.notice(elements, progress).includes(clean.upgrade.levels[clean.level - 1].name));
  progress.buyUpgrade(clean.upgrade.id, 0);
  assert.equal(stains.notice(elements, progress), '');
  assert.deepEqual(missingUpgrades(needs, reader({ [strong.upgrade.id]: strong.level, [clean.upgrade.id]: clean.level })), []);
});
