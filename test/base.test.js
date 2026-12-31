import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOffers } from '../src/base/offers.js';
import { BASE_STREET, COUNTER, SECTION, SHOP, START, VAN, baseColliders, planShop, sectionCenter } from '../src/base/plan.js';
import { describeUpgrade } from '../src/base/sections.js';
import { CONTRACTS } from '../src/contracts/index.js';
import { Progress } from '../src/progress.js';
import { buildStreet } from '../src/street.js';
import { UPGRADES } from '../src/upgrades/catalogue.js';

const RADIUS = 0.4; // Celui du joueur, voir player.js.
const STEP = 0.1;

/** Points où le joueur peut aller à pied depuis `start`. */
function reachable(start, boxes) {
  const free = (x, z) => !boxes.some((box) =>
    x > box.minX - RADIUS && x < box.maxX + RADIUS && z > box.minZ - RADIUS && z < box.maxZ + RADIUS);
  const key = (i, j) => `${i},${j}`;
  const queue = [[0, 0]];
  const seen = new Set([key(0, 0)]);
  const points = [];
  assert.ok(free(start.x, start.z), 'le départ est libre');
  while (queue.length) {
    const [i, j] = queue.pop();
    const [x, z] = [start.x + i * STEP, start.z + j * STEP];
    points.push([x, z]);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = key(i + di, j + dj);
      if (seen.has(next) || !free(x + di * STEP, z + dj * STEP)) continue;
      seen.add(next);
      queue.push([i + di, j + dj]);
    }
  }
  return points;
}

const near = (points, x, z, distance) => points.some(([px, pz]) => Math.hypot(px - x, pz - z) < distance);

test('à pied depuis le départ, on atteint le tableau, la porte du van et chaque rayon', () => {
  const points = reachable(START, [...buildStreet(BASE_STREET).colliders, ...baseColliders()]);
  const side = VAN.z - VAN.width / 2;
  assert.ok(near(points, VAN.x + 2, side - 1.2, 0.2), 'tableau des contrats');
  assert.ok(near(points, VAN.x + 0.6, side - 1.2, 0.2), 'porte latérale');
  for (const section of SHOP.sections) {
    const { x, z } = sectionCenter(section, SECTION.depth + 0.8);
    assert.ok(near(points, x, z, 0.2), `rayon en ${section.x}, ${section.z}`);
  }
  for (const [x, z] of points) {
    assert.ok(Math.abs(x) < BASE_STREET.halfLength && Math.abs(z) < BASE_STREET.halfWidth, 'on ne sort pas de la base');
  }
});

test('le magasin s’agrandit avec le catalogue, sans que les rayons se touchent', () => {
  const doorstep = { minX: -9, maxX: 9, minZ: SHOP.front, maxZ: 0 }; // On n'explore que l'intérieur.
  for (let count = 1; count <= 12; count++) {
    const shop = planShop(count);
    assert.equal(shop.sections.length, count);
    const boxes = shop.sections.map((section) => {
      const { x, z } = sectionCenter(section);
      const [w, d] = section.angle ? [SECTION.depth, SECTION.width] : [SECTION.width, SECTION.depth];
      return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
    });
    boxes.push({
      minX: COUNTER.x - COUNTER.width / 2, maxX: COUNTER.x + COUNTER.width / 2,
      minZ: COUNTER.z - COUNTER.depth / 2, maxZ: COUNTER.z + COUNTER.depth / 2,
    });
    boxes.forEach((a, i) => {
      assert.ok(a.minZ >= shop.front - shop.depth && a.maxZ <= shop.front, `rayon ${i} sur ${count} dans le magasin`);
      for (const b of boxes.slice(i + 1)) {
        assert.ok(a.maxX <= b.minX + 1e-9 || b.maxX <= a.minX + 1e-9 || a.maxZ <= b.minZ + 1e-9 || b.maxZ <= a.minZ + 1e-9, `${count} rayons`);
      }
    });
    const points = reachable({ x: 0, z: shop.front - 1 }, [...baseColliders(shop), doorstep]);
    for (const section of shop.sections) {
      const { x, z } = sectionCenter(section, SECTION.depth + 0.8);
      assert.ok(near(points, x, z, 0.2), `rayon accessible, ${count} rayons`);
    }
  }
});

test('la fiche d’un rayon suit le niveau et l’argent, sans rien vendre après le dernier niveau', () => {
  for (const upgrade of UPGRADES) {
    const [{ price, name }] = upgrade.levels;
    const poor = describeUpgrade(upgrade, 0, price - 1);
    assert.ok(poor.blocked && poor.action.includes('manque'));
    const rich = describeUpgrade(upgrade, 0, price);
    assert.ok(!rich.blocked && rich.action.startsWith('E :') && rich.text.includes(name));
    assert.equal(describeUpgrade(upgrade, upgrade.levels.length, 1e6).action, undefined);
  }
});

test('le tableau montre tous les contrats, et dit ce qui manque pour les fermés', () => {
  const progress = new Progress(null);
  const offers = createOffers(progress);
  assert.deepEqual(offers.map(({ contract }) => contract), CONTRACTS);
  for (const { open, condition } of offers) assert.equal(open, condition === '');
  const locked = offers.find(({ open }) => !open);
  for (const { id } of CONTRACTS) progress.completeContract(id, 0);
  assert.ok(createOffers(progress).find(({ contract }) => contract === locked.contract).open);
});

test('le tableau prévient quand des taches demandent un meilleur outil', () => {
  const progress = new Progress(null);
  const contract = { ...CONTRACTS[0], requires: [], tasks: { stains: [{ type: 'moss', level: 1 }] } };
  const [before] = createOffers(progress, [contract]);
  const washer = UPGRADES.find(({ tool }) => tool === 'washer');
  assert.ok(before.open && before.warning.includes(washer.name));
  progress.buyUpgrade(washer.id, 0);
  assert.equal(createOffers(progress, [contract])[0].warning, '');
});

test('le tableau montre les demandes du client et son nouveau message quand on revient', () => {
  const progress = new Progress(null);
  const contract = { ...CONTRACTS[0], message: 'a', visits: [{ message: 'b', thanks: '' }], wishes: [{ text: 'demande', tip: 12 }] };
  const [first] = createOffers(progress, [contract]);
  assert.equal(first.message, 'a');
  assert.ok(first.wishes.includes('demande') && first.wishes.includes('12'));
  progress.completeContract(contract.id, 0);
  assert.equal(createOffers(progress, [contract])[0].message, 'b');
  assert.equal(createOffers(progress, [{ ...contract, wishes: undefined }])[0].wishes, '');
});
