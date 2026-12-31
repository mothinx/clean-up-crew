import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseVolume } from '../src/audio.js';

const root = new URL('../', import.meta.url);

test('chaque son est crédité avec sa page d’origine et sa licence CC0', () => {
  const rows = readFileSync(new URL('CREDITS.md', root), 'utf8').split('\n').filter((line) => line.startsWith('|'));
  const files = readdirSync(new URL('src/sounds/', root));
  assert.ok(files.length > 0);
  for (const file of files) {
    const row = rows.find((line) => line.includes(`\`${file}\``));
    assert.ok(row, `${file} manque dans CREDITS.md`);
    assert.match(row, /https:\/\/\S+/, `${file} : lien manquant`);
    assert.match(row, /CC0/, `${file} : licence CC0 manquante`);
    assert.match(row, /\d{4}-\d{2}-\d{2}/, `${file} : date manquante`);
  }
});

test('un volume enregistré illisible revient au réglage par défaut', () => {
  assert.equal(parseVolume('0'), 0);
  assert.equal(parseVolume('0.4'), 0.4);
  for (const bad of [null, '', 'abc', '3', '-1']) assert.equal(parseVolume(bad), 0.7);
});
