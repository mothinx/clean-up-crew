import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSkylineGeometry } from '../src/skyline.js';
import { HALF_LENGTH, HALF_WIDTH } from '../src/world.js';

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
