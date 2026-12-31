// Mesure de performance, chargée seulement avec ?perf dans l'adresse (voir CLAUDE.md).
// On chronomètre la boucle de rendu elle-même : les FPS sont plafonnés par l'écran et cachent les régressions.
import { BUDGET_MS, summarize } from './perfStats.js';

const DEFAULT_FRAMES = 1200;
// En dessous, un pas de simulation dépasserait la limite de 50 ms de la boucle de jeu.
const MIN_FRAMES = 240;
const ROUTE_SECONDS = 10;

/** Chronomètre GPU (WebGL). `available` est faux si le navigateur ne le propose pas. */
class GpuTimer {
  #gl;
  #ext;
  #pending = [];

  constructor(gl) {
    this.#gl = gl;
    this.#ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.available = Boolean(this.#ext);
    this.samples = [];
  }

  begin() {
    if (!this.available) return;
    const query = this.#gl.createQuery();
    this.#gl.beginQuery(this.#ext.TIME_ELAPSED_EXT, query);
    this.#pending.push(query);
  }

  end() {
    if (this.available) this.#gl.endQuery(this.#ext.TIME_ELAPSED_EXT);
  }

  /** Lit les résultats prêts. Le GPU répond avec quelques frames de retard. */
  collect() {
    if (!this.available) return;
    const gl = this.#gl;
    const disjoint = gl.getParameter(this.#ext.GPU_DISJOINT_EXT);
    while (this.#pending.length && gl.getQueryParameter(this.#pending[0], gl.QUERY_RESULT_AVAILABLE)) {
      const query = this.#pending.shift();
      if (!disjoint) this.samples.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(query);
    }
  }

  async finish() {
    for (let i = 0; i < 60 && this.#pending.length; i++) {
      await new Promise(requestAnimationFrame);
      this.collect();
    }
  }
}

/** Trajet fixe : descendre la rue en lavant, le regard balayant de gauche à droite. */
function followRoute({ input, camera }, seconds) {
  input.release();
  input.keys.add('KeyW');
  input.using = true;
  camera.rotation.set(-0.25, -Math.PI / 2 - Math.sin(seconds * 1.3) * 0.7, 0);
}

/** Joue le trajet en `frames` images. Le pas de temps est fixe : chaque mesure calcule la même chose. */
function playRoute(game, frames, gpu) {
  const { renderer, frame } = game;
  const step = (ROUTE_SECONDS * 1000) / frames;
  const cpu = [];
  const interval = [];
  let clock = performance.now();
  let previous = null;
  let count = 0;
  let drawCalls = 0;
  game.reset();
  frame(clock); // Cale l'horloge du jeu sur la nôtre avant la première mesure.

  return new Promise((resolve) => {
    renderer.setAnimationLoop((now) => {
      if (count === frames) {
        renderer.setAnimationLoop(null);
        resolve({ cpu, interval, drawCalls });
        return;
      }
      followRoute(game, (count * step) / 1000);
      clock += step;
      gpu?.collect();
      renderer.info.reset();

      gpu?.begin();
      const start = performance.now();
      frame(clock);
      cpu.push(performance.now() - start);
      gpu?.end();

      if (previous !== null) interval.push(now - previous);
      previous = now;
      drawCalls = Math.max(drawCalls, renderer.info.render.calls);
      count++;
    });
  });
}

const ms = (value) => value.toFixed(2);

function toMarkdown(report) {
  const row = (name, stats) => (stats
    ? `| ${name} | ${ms(stats.median)} | ${ms(stats.p95)} | ${ms(stats.mean)} | ${ms(stats.max)} |`
    : `| ${name} | Non mesuré | | | |`);
  return [
    `Rendu : ${report.renderer}${report.software ? ' (logiciel, sans GPU)' : ''}`,
    `Image : ${report.width} × ${report.height}, ${report.frames} frames, ${report.drawCalls} draw calls max`,
    `Navigateur : ${report.browser}`,
    ...report.warnings.map((warning) => `Attention : ${warning}`),
    '',
    '| Par frame (ms) | Médiane | p95 | Moyenne | Max |',
    '| --- | --- | --- | --- | --- |',
    row('CPU, boucle de rendu', report.cpu),
    row('GPU', report.gpu),
    row('Entre deux frames (plafonné par l’écran)', report.interval),
    '',
    `Budget à 120 images par seconde : ${ms(BUDGET_MS)} ms. CPU au-dessus : ${report.cpu.overBudget} frame(s) sur ${report.cpu.count}.`,
  ].join('\n');
}

function createPanel() {
  const panel = document.createElement('div');
  panel.id = 'perf';
  const text = document.createElement('pre');
  panel.append(text);
  document.body.append(panel);
  return {
    show(message) { text.textContent = message; },
    finish(markdown) {
      text.textContent = markdown;
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.textContent = 'Copier';
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(markdown);
          copy.textContent = 'Copié';
        } catch {
          copy.textContent = 'Copie refusée : sélectionnez le texte';
        }
      });
      const again = document.createElement('button');
      again.type = 'button';
      again.textContent = 'Relancer';
      again.addEventListener('click', () => location.reload());
      panel.append(copy, again);
    },
  };
}

/**
 * Lance la mesure et affiche le résultat, aussi disponible dans `window.__perf` pour un script.
 * `frames` : nombre d'images mesurées. Moins d'images raccourcit la mesure sur une machine sans GPU.
 */
export async function runPerf(game, requestedFrames) {
  const frames = Math.max(MIN_FRAMES, Math.floor(requestedFrames) || DEFAULT_FRAMES);
  const { renderer } = game;
  const gl = renderer.getContext();
  const panel = createPanel();
  const warnings = new Set();
  const onHidden = () => { if (document.hidden) warnings.add('l’onglet a été caché pendant la mesure, relancez-la.'); };
  const onResize = () => warnings.add('la fenêtre a changé de taille pendant la mesure, relancez-la.');
  document.addEventListener('visibilitychange', onHidden);
  addEventListener('resize', onResize);
  onHidden();

  // Le jeu fait deux rendus par frame : on additionne leurs draw calls.
  renderer.info.autoReset = false;
  panel.show('Préparation…');
  await playRoute(game, MIN_FRAMES, null); // Trajet complet non mesuré : compile les shaders.

  panel.show('Mesure en cours…');
  const gpu = new GpuTimer(gl);
  const { cpu, interval, drawCalls } = await playRoute(game, frames, gpu);
  await gpu.finish();
  document.removeEventListener('visibilitychange', onHidden);
  removeEventListener('resize', onResize);

  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  const report = {
    renderer: name,
    software: /swiftshader|llvmpipe|softpipe|basic render/i.test(name),
    browser: navigator.userAgent,
    width: gl.drawingBufferWidth,
    height: gl.drawingBufferHeight,
    frames,
    budget: BUDGET_MS,
    drawCalls,
    cpu: summarize(cpu),
    gpu: summarize(gpu.samples),
    interval: summarize(interval),
    warnings: [...warnings],
  };
  const markdown = toMarkdown(report);
  window.__perf = { ...report, markdown };
  console.log(markdown);
  panel.finish(markdown);
}
