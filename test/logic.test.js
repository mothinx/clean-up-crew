import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moveWithCollisions } from '../src/collision.js';
import { BUDGET_MS, summarize } from '../src/perfStats.js';
import { createSkylineGeometry } from '../src/skyline.js';
import { StainMask } from '../src/stainMask.js';
import { HALF_LENGTH, HALF_WIDTH } from '../src/world.js';

const opaque = (size) => new StainMask(new Uint8Array(size * size * 4).fill(255), size);

test('effacer réduit la saleté uniquement sous l’outil', () => {
  const mask = opaque(32);
  assert.equal(mask.erase(0.5, 0.5, 0.25, 255), true);
  assert.equal(mask.data[(16 * 32 + 16) * 4 + 3], 0);
  assert.equal(mask.data[3], 255);
  assert.ok(mask.remaining > 0.7 && mask.remaining < 0.95);
});

test('un outil lent finit toujours par tout effacer', () => {
  const mask = opaque(16);
  for (let i = 0; i < 300; i++) mask.erase(0.5, 0.5, 1, 0.01);
  assert.equal(mask.remaining, 0);
  assert.equal(mask.erase(0.5, 0.5, 1, 0.01), false);
});

test('effacer hors de l’image ne change rien', () => {
  const mask = opaque(16);
  assert.equal(mask.erase(3, 3, 0.2, 255), false);
  assert.equal(mask.remaining, 1);
});

test('reset rend la tache intacte', () => {
  const mask = opaque(16);
  mask.erase(0.5, 0.5, 1, 255);
  mask.reset();
  assert.equal(mask.remaining, 1);
  assert.equal(mask.data[3], 255);
});

test('le joueur glisse le long d’un mur sans le traverser', () => {
  const wall = [{ minX: 1, maxX: 2, minZ: -5, maxZ: 5 }];
  const position = { x: 0, z: 0 };
  for (let i = 0; i < 50; i++) moveWithCollisions(position, 0.1, 0.05, 0.4, wall);
  assert.ok(position.x <= 0.6 && position.x > 0.45);
  assert.ok(Math.abs(position.z - 2.5) < 1e-9);
});

test('le résumé des mesures donne médiane, p95 et dépassements du budget', () => {
  const stats = summarize(Array.from({ length: 100 }, (_, i) => 100 - i));
  assert.equal(stats.median, 51);
  assert.equal(stats.p95, 96);
  assert.equal(stats.mean, 50.5);
  assert.equal(stats.max, 100);
  assert.equal(stats.overBudget, 100 - Math.floor(BUDGET_MS));
  assert.equal(summarize([]), null);
});

test('la ville au loin reste hors du quartier et dans le champ de la caméra', () => {
  const { position } = createSkylineGeometry().attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    assert.ok(Number.isFinite(x + y + z));
    if (y < 0) continue; // Le sol passe sous le quartier.
    assert.ok(Math.abs(x) > HALF_LENGTH + 5 || Math.abs(z) > HALF_WIDTH + 5, `sommet dans le quartier : ${x}, ${z}`);
    assert.ok(Math.hypot(x, y, z) < 450, `sommet trop loin : ${x}, ${y}, ${z}`);
  }
});
