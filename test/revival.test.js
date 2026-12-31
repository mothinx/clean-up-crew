import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isBlocked } from '../src/litterRules.js';
import { PLACES } from '../src/places/index.js';
import { Life, MAP_SIZE } from '../src/revival/life.js';
import { outside } from '../src/revival/residents.js';
import { Walker } from '../src/revival/walker.js';

const bounds = { halfLength: 20, halfWidth: 20 };
const chore = (x, z) => ({ position: { x, z }, done: false, isDone() { return this.done; } });
const at = (life, x, z) => {
  const cell = (value) => Math.floor(((value + 20) / 40) * MAP_SIZE);
  return life.map[cell(z) * MAP_SIZE + cell(x)] / 255;
};
const settle = (life) => { for (let i = 0; i < 600; i++) life.update(1 / 60); };

test('nettoyer ranime surtout les alentours, puis tout le lieu', () => {
  const chores = [chore(-12, 0), chore(12, 0)];
  const life = new Life(bounds);
  life.load(chores);
  life.reset();
  assert.equal(life.overall, 0);
  assert.equal(Math.max(...life.map), 0);

  chores[0].done = true;
  life.update(1 / 60);
  assert.ok(at(life, -12, 0) < 0.1, 'le changement est progressif');
  settle(life);
  assert.ok(at(life, -12, 0) > 0.9 && at(life, 12, 0) < 0.1);
  assert.equal(life.overall, 0.5);
  assert.equal(life.update(1 / 60), false, 'plus rien ne bouge, plus rien à recalculer');

  chores[1].done = true;
  settle(life);
  assert.equal(Math.min(...life.map), 255);
  assert.equal(life.overall, 1);
});

test('un nouveau contrat repart de zéro, et un lieu sans rien à faire est vivant', () => {
  const life = new Life(bounds);
  life.load([]);
  life.reset();
  assert.equal(life.overall, 1);
  life.load([chore(0, 0)]);
  life.reset();
  assert.equal(life.overall, 0);
  assert.equal(Math.max(...life.map), 0);
});

test('les habitants sortent un par un, et tous quand c’est propre', () => {
  assert.equal(outside(0, 6), 0);
  assert.equal(outside(0.5, 6), 3);
  assert.equal(outside(1, 6), 6);
});

for (const { id, walks = [], shape, groundHeight } of PLACES) {
  test(`lieu ${id} : les promenades des habitants évitent tous les obstacles`, () => {
    const boxes = shape().colliders.map(({ minX, maxX, minZ, maxZ }) => ({ minX: minX - 0.25, maxX: maxX + 0.25, minZ: minZ - 0.25, maxZ: maxZ + 0.25 }));
    for (const path of walks) {
      const [start, second] = path.map(([x, z]) => ({ x, z }));
      // L'habitant peut sortir d'un obstacle, comme sa maison : seulement au départ.
      const others = boxes.filter((box) => !isBlocked(start, second, [box]));
      const walker = new Walker(path);
      for (let i = 0; i < 90 * 30; i++) {
        const from = { x: walker.x, z: walker.z };
        walker.update(1 / 30, { x: 1000, z: 1000 });
        assert.ok(!isBlocked(from, walker, others), `obstacle en ${walker.x.toFixed(1)}, ${walker.z.toFixed(1)}`);
        assert.ok(Number.isFinite(groundHeight(walker.x, walker.z)));
      }
    }
  });
}

test('un habitant s’arrête et salue le joueur, puis reprend sa route', () => {
  const walker = new Walker([[0, 0], [0, 10]]);
  const run = (seconds, player) => { for (let i = 0; i < seconds * 60; i++) walker.update(1 / 60, player); };
  run(2, { x: 50, z: 0 });
  const near = { x: walker.x + 1, z: walker.z };
  run(1, near);
  const { z } = walker;
  assert.equal(walker.wave, 1);
  assert.equal(walker.swing, 0);
  assert.ok(Math.abs(walker.heading - Math.PI / 2) < 0.05, 'tourné vers le joueur');
  run(3, near);
  assert.equal(walker.z, z);
  assert.equal(walker.wave, 0, 'il baisse le bras');
  run(2, { x: 50, z: 0 });
  assert.ok(walker.z > z + 1);
});
