import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { CONTRACTS } from '../src/contracts/index.js';
import { Job } from '../src/contracts/job.js';
import { Hunt } from '../src/finds/hunt.js';
import { DUPLICATE_PAY, FINDS, chooseFind } from '../src/finds/index.js';
import { Progress } from '../src/progress.js';

const [contract] = CONTRACTS;

function createHunt(progress = new Progress(null)) {
  const camera = new THREE.PerspectiveCamera();
  const found = [];
  const hunt = new Hunt({
    scene: new THREE.Scene(), camera, world: { colliders: [] }, hud: { setAction() {} }, progress,
    refreshShadows() {}, onFound: (find) => found.push(find), random: () => 0,
  });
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
    assert.ok(Number.isSafeInteger(reward) && reward > DUPLICATE_PAY, id);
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
    progress.addFind(find.id, 0);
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

test('un objet rapporte son prix la première fois, puis presque rien', () => {
  const progress = new Progress(null);
  const job = new Job({ progress, onGain() {} });
  const [find] = FINDS;
  job.load(contract);
  assert.equal(job.findPicked(find), true);
  assert.equal(progress.money, find.reward);
  assert.equal(job.findPicked(find), false);
  assert.equal(progress.money, find.reward + DUPLICATE_PAY);
  const { total, finds } = job.finish();
  assert.deepEqual(finds, { count: 2, pay: find.reward + DUPLICATE_PAY });
  assert.equal(total, contract.bonus + find.reward + DUPLICATE_PAY);
});
