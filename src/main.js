import * as THREE from 'three';
import { Sounds } from './audio.js';
import { Cleaning } from './cleaning.js';
import { Collecting } from './collecting.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { Player } from './player.js';
import { Progress } from './progress.js';
import { createSkyline } from './skyline.js';
import { TOOLS } from './tools/index.js';
import { Equipment } from './upgrades/equipment.js';
import { createVolumeControl } from './volume.js';
import { createWorld } from './world.js';

const hud = new Hud(() => play());
const canvas = document.getElementById('game');
const sounds = new Sounds(TOOLS.map(({ sound }) => sound));
createVolumeControl(sounds);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (error) {
  hud.setError('Votre navigateur ne peut pas afficher la 3D : WebGL 2 est indisponible ou désactivé.');
  throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.autoClear = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 500);
camera.rotation.order = 'YXZ';
scene.add(camera);

const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const world = createWorld(scene, anisotropy);
const player = new Player(camera, world.colliders);
const progress = new Progress();
const equipment = new Equipment(TOOLS, (id) => progress.upgradeLevel(id));
const collecting = new Collecting({
  scene, camera, world, hud, anisotropy, equipment,
  refreshShadows: () => { renderer.shadowMap.needsUpdate = true; },
});
createSkyline(scene, anisotropy);
const cleaning = new Cleaning({ scene, camera, world, hud, player, sounds, equipment });

// Une fonctionnalité du jeu : reset() en début de partie, update(dt, input) quand on joue et, au besoin,
// animate(dt) hors pause, stop() quand la partie s'arrête, done quand son objectif est atteint.
// Le joueur passe en premier : la visée des autres dépend de sa position.
const systems = [
  player,
  cleaning,
  collecting,
];

// La ville ne bouge pas : on ne recalcule les ombres que si un détritus disparaît ou revient.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

const params = new URLSearchParams(location.search);
const measuring = params.has('perf'); // ?perf : mesure de performance, voir perf.js

let state = 'menu'; // menu, playing, paused, won
let elapsed = 0;

const input = new Input({
  active: () => state === 'playing' && !measuring,
  onLook: (dx, dy) => player.look(dx, dy),
  onCrouch: () => player.crouch.toggle(),
  onJump: () => player.jump.press(),
  onSelectTool: (index) => cleaning.selectTool(index),
  onCycleTool: (step) => cleaning.cycleTool(step),
  onInteract: () => collecting.interact(),
});

function reset() {
  elapsed = 0;
  for (const system of systems) system.reset();
}

/** Fin ou pause de la partie : plus aucune touche ni aucun effet en cours. */
function stopPlaying(nextState) {
  state = nextState;
  input.release();
  for (const system of systems) system.stop?.();
  sounds.setPlaying(false);
}

async function play() {
  sounds.start();
  try {
    await canvas.requestPointerLock();
  } catch {
    // Après Échap, le navigateur refuse de recapturer la souris pendant environ une seconde.
    hud.setError('Le navigateur n’a pas pu capturer la souris. Attendez une seconde, puis réessayez.');
  }
}

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) {
    if (state === 'won') reset();
    state = 'playing';
    sounds.setPlaying(true);
    hud.showGame();
  } else if (state === 'playing') {
    stopPlaying('paused');
    hud.showPause();
  }
});

function win() {
  stopPlaying('won');
  document.exitPointerLock();
  hud.showVictory(elapsed, cleaning.stains.length, collecting.litter.total);
}

function updateGame(dt) {
  elapsed += dt;
  for (const system of systems) system.update(dt, input);
  if (systems.every(({ done }) => done !== false)) win();
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  for (const view of [camera, cleaning.toolView.camera]) {
    view.aspect = innerWidth / innerHeight;
    view.updateProjectionMatrix();
  }
}
addEventListener('resize', resize);
resize();
reset();

let previous = performance.now();
function frame(now) {
  // Borné : après un onglet en arrière-plan, on ne traverse pas les murs.
  const dt = Math.max(0, Math.min((now - previous) / 1000, 0.05));
  previous = now;

  if (state === 'playing') updateGame(dt);
  if (state !== 'paused') {
    for (const system of systems) system.animate?.(dt);
  }

  renderer.clear();
  renderer.render(scene, camera);
  if (state === 'playing' || state === 'paused') {
    renderer.clearDepth();
    renderer.render(cleaning.toolView.scene, cleaning.toolView.camera);
  }
}

if (measuring) {
  import('./perf.js').then(({ runPerf }) => {
    state = 'playing';
    hud.showGame();
    return runPerf({ renderer, frame, camera, input, reset }, params.get('perf'));
  }).catch((error) => {
    renderer.setAnimationLoop(null);
    hud.setError('La mesure de performance a échoué.');
    document.getElementById('overlay').hidden = false;
    throw error;
  });
} else {
  renderer.setAnimationLoop(frame);
}

// Accès pour les tests automatiques, absent du jeu publié.
if (import.meta.env.MODE !== 'production') {
  window.__game = { THREE, renderer, scene, camera, progress, stains: cleaning.stains, litter: collecting.litter, world, state: () => state };
  window.__game = { THREE, renderer, scene, camera, stains: cleaning.stains, litter: collecting.litter, world, sounds, state: () => state };
}
