import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moveWithCollisions } from '../src/collision.js';
import { Crouch } from '../src/crouch.js';
import { Jump } from '../src/jump.js';
import { BUDGET_MS, summarize } from '../src/perfStats.js';
import { StainMask } from '../src/stainMask.js';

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

test('le pourcentage affiché va de 0 à 100 et n’atteint 100 que tache propre', () => {
  const mask = opaque(10);
  assert.equal(mask.cleanedPercent(0.5), 0);
  mask.left = mask.total * 0.75;
  assert.equal(mask.cleanedPercent(0.5), 50);
  mask.left = mask.total * 0.5;
  assert.equal(mask.cleanedPercent(0.5), 99);
  mask.left = mask.total * 0.499;
  assert.equal(mask.cleanedPercent(0.5), 100);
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

test('s’accroupir baisse les yeux progressivement, se relever les ramène à leur hauteur', () => {
  const crouch = new Crouch();
  crouch.toggle();
  let previous = 0;
  for (let i = 0; i < 30; i++) {
    crouch.update(1 / 60);
    assert.ok(crouch.drop >= previous && crouch.drop - previous < 0.15);
    previous = crouch.drop;
  }
  assert.equal(crouch.drop, 0.75);
  crouch.toggle();
  for (let i = 0; i < 30; i++) crouch.update(1 / 60);
  assert.equal(crouch.drop, 0);
});

test('reset remet tout de suite le joueur debout', () => {
  const crouch = new Crouch();
  crouch.toggle();
  crouch.update(1);
  crouch.reset();
  assert.equal(crouch.active, false);
  assert.equal(crouch.drop, 0);
});

/** Joue un saut entier et donne sa hauteur maximale et sa durée. */
function playJump(fps) {
  const jump = new Jump();
  jump.press();
  let top = 0;
  let frames = 0;
  do {
    jump.update(1 / fps);
    top = Math.max(top, jump.height);
    frames++;
  } while (!jump.grounded && frames < 1000);
  assert.equal(jump.height, 0);
  return { top, seconds: frames / fps };
}

test('le saut est le même à 30 et à 240 images par seconde', () => {
  const slow = playJump(30);
  const fast = playJump(240);
  assert.ok(Math.abs(slow.top - 0.9) < 0.01 && Math.abs(fast.top - 0.9) < 0.01);
  assert.ok(Math.abs(slow.seconds - fast.seconds) <= 1 / 30);
});

test('pas de double saut, mais un appui juste avant le sol relance un saut', () => {
  const jump = new Jump();
  jump.press();
  for (let i = 0; i < 30; i++) jump.update(0.01);
  const { velocity } = jump;
  jump.press();
  jump.update(0.01);
  assert.ok(jump.velocity < velocity);
  while (!jump.grounded) jump.update(0.01);
  jump.update(0.01);
  assert.equal(jump.grounded, true);

  jump.press();
  jump.update(0.01);
  while (jump.velocity > 0 || jump.height > 0.2) jump.update(0.01);
  jump.press();
  while (!jump.grounded) jump.update(0.01);
  jump.update(0.01);
  assert.ok(jump.height > 0);
});
