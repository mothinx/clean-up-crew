import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { DUPLICATE_FIND_PAY } from '../src/balance.js';
import { CONTRACTS } from '../src/contracts/index.js';
import { Job } from '../src/contracts/job.js';
import { Hunt } from '../src/finds/hunt.js';
import { FINDS, chooseFind, collectFind } from '../src/finds/index.js';
import { Progress } from '../src/progress.js';

const [contract] = CONTRACTS;

function createHunt(progress = new Progress(null)) {
  const camera = new THREE.PerspectiveCamera();
  const found = [];
  const hunt = new Hunt({
    camera, hud: { setAction() {} }, progress,
    refreshShadows() {}, onFound: (find) => found.push(find), random: () => 0,
  });
  hunt.enter({ scene: new THREE.Scene(), colliders: [], groundHeight: () => 0 });
  const lookAtFind = () => {
    const { position } = hunt.target;
    camera.position.set(position.x + 1, 1.65, position.z);
    camera.lookAt(position);
  };
  return { hunt, found, camera, lookAtFind };
}

test('chaque objet rare a un identifiant unique, un prix et un modèle posé sur le sol', () => {
  assert.equal(new Set(FINDS.map(({ id }) => id)).size, FINDS.length);
  for (const { id, name, icon, description, reward, build } of FINDS) {
    assert.ok(name && icon && description, id);
    assert.ok(Number.isSafeInteger(reward) && reward > DUPLICATE_FIND_PAY, id);
    const model = build();
    model.computeBoundingBox();
    const size = model.boundingBox.getSize(new THREE.Vector3());
    assert.ok(Math.abs(model.boundingBox.min.y) < 1e-6, id);
    assert.ok(Math.max(size.x, size.y, size.z) > 0.1 && Math.max(size.x, size.y, size.z) < 0.6, id);
  }
});

test('le jeu cache d’abord ce qui manque à la collection', () => {
  const progress = new Progress(null);
  const seen = FINDS.map(() => {
    const find = chooseFind(progress);
    progress.addFind(find.id);
    return find;
  });
  assert.equal(new Set(seen).size, FINDS.length);
  assert.ok(FINDS.includes(chooseFind(progress))); // Collection complète.
});

test('l’objet se ramasse une seule fois, de près', () => {
  const { hunt, found, camera, lookAtFind } = createHunt();
  hunt.load(contract);
  hunt.reset();
  assert.equal(hunt.done, undefined); // Il ne compte pas pour finir le contrat.
  camera.position.set(100, 1.65, 100);
  assert.equal(hunt.interact(), false);
  lookAtFind();
  assert.equal(hunt.interact(), true);
  assert.deepEqual(found, [FINDS[0]]);
  assert.equal(hunt.interact(), false);
  hunt.animate(1);
  assert.equal(hunt.mesh.visible, false);
});

test('un contrat sans cachette n’a pas d’objet rare', () => {
  const { hunt } = createHunt();
  hunt.load({});
  hunt.reset();
  hunt.update();
  hunt.animate(0.1);
  assert.equal(hunt.mesh.visible, false);
  assert.equal(hunt.interact(), false);
});

test('un objet rapporte son prix la première fois, puis presque rien, et figure dans le bilan', () => {
  const progress = new Progress(null);
  const job = new Job(progress);
  const [find] = FINDS;
  job.contract = contract;
  assert.deepEqual(collectFind(find, progress, job), { isNew: true, pay: find.reward });
  assert.deepEqual(collectFind(find, progress, job), { isNew: false, pay: DUPLICATE_FIND_PAY });
  assert.equal(progress.timesFound(find.id), 2);
  const { total, lines } = job.finish();
  assert.equal(lines.filter(({ label }) => label.includes(find.name)).length, 2);
  assert.equal(total, contract.bonus + find.reward + DUPLICATE_FIND_PAY);
  assert.equal(progress.money, total);
});

test('l’objet rare suit le joueur dans un autre lieu', () => {
  const { hunt } = createHunt();
  const scene = new THREE.Scene();
  const colliders = [];
  hunt.enter({ scene, colliders, groundHeight: () => 2 });
  hunt.load({ hidingSpots: [[3, 4]] });
  hunt.reset();
  assert.equal(hunt.mesh.parent, scene);
  assert.equal(hunt.colliders, colliders);
  assert.deepEqual(hunt.mesh.position.toArray(), [3, 2, 4]);
});
