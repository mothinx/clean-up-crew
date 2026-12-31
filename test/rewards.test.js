import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { CONTRACTS } from '../src/contracts/index.js';
import { Job } from '../src/contracts/job.js';
import { FINDS, collectFind } from '../src/finds/index.js';
import { Progress } from '../src/progress.js';
import { REWARDS, rewardSounds } from '../src/rewards.js';

const nameOf = ({ url }) => url.pathname.split('/').at(-1);

function setup() {
  const progress = new Progress(null);
  const job = new Job(progress);
  const played = [];
  for (const { listen } of REWARDS) listen({ job, progress }, (sound) => played.push(sound));
  [job.contract] = CONTRACTS;
  return { progress, job, played: () => played.splice(0).map(nameOf) };
}

test('chaque récompense joue ses sons au bon moment', () => {
  const { progress, job, played } = setup();
  const { stains, litter } = job.contract.tasks;
  job.complete('stains', [stains[0]]);
  assert.deepEqual(played(), ['stain.mp3', 'money.mp3']);
  job.complete('litter', litter.slice(0, 2));
  assert.deepEqual(played(), ['litter.mp3', 'money.mp3'], 'un seul son pour tout le sac');
  job.finish();
  assert.deepEqual(played(), ['contract.mp3']);
  progress.earn(50);
  assert.equal(progress.buyUpgrade('bag', 10_000), false);
  assert.deepEqual(played(), [], 'un achat refusé ne sonne pas');
  assert.equal(progress.buyUpgrade('bag', 10), true);
  assert.deepEqual(played(), ['upgrade.mp3']);
  collectFind(FINDS[0], progress, job);
  assert.deepEqual(played(), ['find.mp3', 'money.mp3']);
  collectFind(FINDS[0], progress, job);
  assert.deepEqual(played(), ['money.mp3'], 'objet déjà dans la collection');
});

test('chaque son de récompense existe et est chargé d’avance', () => {
  const sounds = rewardSounds();
  assert.equal(new Set(sounds).size, sounds.length);
  for (const { url, level } of sounds) {
    assert.ok(existsSync(url), String(url));
    assert.ok(level > 0 && level <= 1);
  }
});
