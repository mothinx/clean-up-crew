import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STAIN_PAY } from '../src/balance.js';
import { STAIN_TYPES } from '../src/stainTypes/index.js';
import { TOOLS } from '../src/tools/index.js';

test('chaque sorte de tache a ses noms, un outil qui existe, un dessin et une paie', () => {
  for (const [id, { name, toughName, tool, bump, paint }] of Object.entries(STAIN_TYPES)) {
    assert.ok(name && toughName && name !== toughName, id);
    assert.ok(TOOLS.some((known) => known.id === tool), id);
    assert.ok(bump > 0 && typeof paint === 'function', id);
    assert.ok(Number.isInteger(STAIN_PAY[id]) && STAIN_PAY[id] > 0, id);
  }
  assert.deepEqual(Object.keys(STAIN_PAY).sort(), Object.keys(STAIN_TYPES).sort());
});

test('chaque outil sert à plusieurs sortes de taches', () => {
  for (const { id } of TOOLS) assert.ok(Object.values(STAIN_TYPES).filter(({ tool }) => tool === id).length > 1, id);
});
