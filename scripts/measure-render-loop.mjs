// Lance le test ?perf du jeu (src/perf.js) dans Chrome et affiche le résultat dans le terminal.
// Usage : npm run perf [-- <url d'une version déjà servie>]
// Sans URL, compile et sert la version de production du dossier courant.
import { existsSync } from 'node:fs';
import os from 'node:os';
import { chromium } from 'playwright-core';
import { build, preview } from 'vite';

const SANDBOX_CHROMIUM = '/opt/pw-browsers/chromium';
// Sans écran, pas de GPU : une petite image accélère le rendu logiciel sans changer la boucle CPU.
const headless = process.platform === 'linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY;
// Avec un écran, un seul lancement, pour ne pas déranger la personne devant l'ordinateur.
const runs = headless ? 3 : 1;

let [url] = process.argv.slice(2);
let server;
let browser;
try {
  if (!url) {
    await build({ logLevel: 'warn' });
    server = await preview({ logLevel: 'warn' });
    url = server.resolvedUrls.local[0];
  }
  const target = new URL(url);
  target.searchParams.set('perf', headless ? '300' : '');

  browser = await chromium.launch({
    headless,
    ...(existsSync(SANDBOX_CHROMIUM) ? { executablePath: SANDBOX_CHROMIUM } : { channel: 'chrome' }),
  });
  console.log(`Machine : ${os.cpus()[0]?.model}, ${os.cpus().length} cœurs, ${os.platform()}`);
  for (let run = 1; run <= runs; run++) {
    const page = await browser.newPage({ viewport: headless ? { width: 320, height: 180 } : { width: 1280, height: 720 } });
    const failure = new Promise((_, reject) => page.once('pageerror', reject));
    await page.goto(target.href);
    const done = page.waitForFunction(() => window.__perf, null, { timeout: 120_000, polling: 500 });
    const result = await Promise.race([done, failure]);
    console.log(`\nMesure ${run} sur ${runs}\n${await result.evaluate((perf) => perf.markdown)}`);
    await page.close();
  }
} finally {
  await browser?.close();
  await server?.close();
}
