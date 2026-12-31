// Mesure le temps réel de la boucle de rendu, en ms par frame, sans modifier le jeu.
// Usage : npm run perf [-- --size=3440x1440] [-- <url d'une version déjà servie>]
// Sans URL, compile et sert la version de production du dossier courant.
import { existsSync } from 'node:fs';
import os from 'node:os';
import { chromium } from 'playwright-core';
import { build, preview } from 'vite';

const args = process.argv.slice(2);
const size = args.find((arg) => arg.startsWith('--size='))?.slice(7) ?? '1280x720';
const [width, height] = size.split('x').map(Number);
if (!(width > 0 && height > 0)) throw new Error(`Taille invalide : ${size}. Exemple : --size=1280x720`);
let url = args.find((arg) => !arg.startsWith('--'));

const BUDGET = 1000 / 120;
const WARMUP_MS = 3000;
const MEASURE_MS = 10000;
const SANDBOX_CHROMIUM = '/opt/pw-browsers/chromium';

// Exécuté dans la page avant le jeu : chronomètre chaque appel de la boucle.
function instrument() {
  const probe = { on: false, frames: [], gpuTimer: false, renderer: 'inconnu' };
  window.__probe = probe;
  let gl;
  let timer;
  let pending = [];
  let drawCalls = 0;
  let triangles = 0;

  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const context = getContext.call(this, type, ...rest);
    if (type === 'webgl2' && context && !gl) {
      gl = context;
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      if (info) probe.renderer = gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
      timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      probe.gpuTimer = Boolean(timer);
      for (const [name, countAt] of [['drawArrays', 2], ['drawElements', 1], ['drawArraysInstanced', 2], ['drawElementsInstanced', 1]]) {
        const draw = gl[name];
        gl[name] = function (...args) {
          drawCalls++;
          if (args[0] === gl.TRIANGLES) triangles += (args[countAt] / 3) * (name.endsWith('Instanced') ? args.at(-1) : 1);
          return draw.apply(this, args);
        };
      }
    }
    return context;
  };

  // Le GPU répond quelques frames plus tard.
  function collect() {
    const disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT);
    pending = pending.filter(({ query, frame }) => {
      if (!disjoint && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return true;
      if (!disjoint) frame.gpu = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(query);
      return false;
    });
  }

  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) =>
    raf((now) => {
      if (timer) collect();
      if (!probe.on) return callback(now);
      const frame = { cpu: 0, gpu: null };
      const query = timer && gl.createQuery();
      if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
      drawCalls = 0;
      triangles = 0;
      const start = performance.now();
      callback(now);
      frame.cpu = performance.now() - start;
      frame.drawCalls = drawCalls;
      frame.triangles = triangles;
      if (query) {
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        pending.push({ query, frame });
      }
      probe.frames.push(frame);
    });
}

const quantile = (values, q) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(q * sorted.length) - 1)];
};
const median = (values) => quantile(values, 0.5);

// Sans écran, Chromium reste invisible. Avec un écran, la fenêtre s'ouvre pour utiliser la carte graphique.
const headless = process.platform === 'linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY;
// Avec un écran, une seule partie, pour ne pas déranger la personne devant l'ordinateur.
const RUNS = headless ? 3 : 1;
const browser = await chromium.launch({
  headless,
  ...(existsSync(SANDBOX_CHROMIUM) ? { executablePath: SANDBOX_CHROMIUM } : { channel: 'chrome' }),
});
let server;
const runs = [];
let probe;
try {
  if (!url) {
    await build({ logLevel: 'warn' });
    server = await preview({ logLevel: 'warn' });
    url = server.resolvedUrls.local[0];
  }
  for (let i = 0; i < RUNS; i++) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.addInitScript(instrument);
    await page.goto(url);
    // Scène fixe : départ dans la rue, premier outil actif.
    await page.locator('button:visible').first().click();
    await page.waitForFunction(() => document.pointerLockElement, null, { polling: 200 });
    await page.mouse.down();
    await page.waitForTimeout(WARMUP_MS);
    await page.evaluate(() => { window.__probe.on = true; });
    await page.waitForTimeout(MEASURE_MS);
    probe = await page.evaluate(() => {
      if (!document.pointerLockElement) throw new Error('La partie s’est arrêtée pendant la mesure.');
      window.__probe.on = false;
      return window.__probe;
    });
    if (probe.frames.length === 0) throw new Error('Aucune frame mesurée.');
    runs.push(probe.frames);
    await page.close();
  }
} finally {
  await browser.close();
  await server?.close();
}

const software = /swiftshader|llvmpipe|softpipe|basic render|software/i.test(probe.renderer);
const hasGpu = !software && probe.gpuTimer;
const gpuTimes = (frames) => frames.filter((f) => f.gpu !== null).map((f) => f.gpu);
const over = (frames) => (100 * frames.filter((f) => Math.max(f.cpu, f.gpu ?? 0) > BUDGET).length) / frames.length;
const format = (value, digits) => value.toFixed(digits).replace('.', ',');
// Médiane des mesures, puis la plus basse et la plus haute : l'écart entre elles est le bruit.
const show = (stat, digits = 2) => {
  const values = runs.map(stat);
  return `${format(median(values), digits)} | ${format(Math.min(...values), digits)} à ${format(Math.max(...values), digits)}`;
};

console.log(`Mode : ${software ? 'SANS GPU (rendu logiciel)' : 'AVEC GPU'}`);
console.log(`Rendu : ${probe.renderer}`);
console.log(`Machine : ${os.cpus()[0]?.model}, ${os.cpus().length} cœurs, ${os.platform()}`);
console.log(`Conditions : ${width} × ${height}, ${RUNS} mesure(s) de ${MEASURE_MS / 1000} s, ${runs.map((r) => r.length).join(' / ')} frames\n`);
console.log('| Métrique | Médiane des mesures | Min à max | Budget 120 FPS |');
console.log('| --- | --- | --- | --- |');
console.log(`| Boucle CPU, médiane (ms) | ${show((r) => median(r.map((f) => f.cpu)))} | 8,33 |`);
console.log(`| Boucle CPU, p95 (ms) | ${show((r) => quantile(r.map((f) => f.cpu), 0.95))} | 8,33 |`);
if (hasGpu && runs.every((r) => gpuTimes(r).length)) {
  console.log(`| Rendu GPU, médiane (ms) | ${show((r) => median(gpuTimes(r)))} | 8,33 |`);
  console.log(`| Rendu GPU, p95 (ms) | ${show((r) => quantile(gpuTimes(r), 0.95))} | 8,33 |`);
  console.log(`| Frames au-dessus du budget (%) | ${show(over)} | 0 |`);
} else {
  console.log(`| Rendu GPU (ms) | Non mesuré : ${software ? 'pas de GPU' : 'chronomètre GPU indisponible'} | Sans objet | 8,33 |`);
}
console.log(`| Draw calls par frame | ${show((r) => median(r.map((f) => f.drawCalls)), 0)} | Sans objet |`);
console.log(`| Triangles par frame | ${show((r) => median(r.map((f) => f.triangles)), 0)} | Sans objet |`);
