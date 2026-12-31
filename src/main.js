import * as THREE from 'three';
import { Sounds } from './audio.js';
import { Cleaning } from './cleaning.js';
import { Collecting } from './collecting.js';
import { findContract } from './contracts/index.js';
import { Job } from './contracts/job.js';
import { createContractMenu } from './contracts/menu.js';
import { createPaySummary } from './contracts/summary.js';
import { loadTasks } from './contracts/tasks/index.js';
import { element } from './dom.js';
import { createCollection, showFind } from './finds/display.js';
import { Hunt } from './finds/hunt.js';
import { collectFind } from './finds/index.js';
import { Hud, formatTime } from './hud.js';
import { Input } from './input.js';
import { MoneyDisplay } from './money.js';
import { Player } from './player.js';
import { Progress } from './progress.js';
import { createSkyline } from './skyline.js';
import { TOOLS } from './tools/index.js';
import { Equipment } from './upgrades/equipment.js';
import { createVolumeControl } from './volume.js';
import { createWorld } from './world.js';

const params = new URLSearchParams(location.search);
const measuring = params.has('perf'); // ?perf : mesure de performance, voir perf.js

const hud = new Hud({ onButton: () => (state === 'won' ? showBase() : play()), onQuit: () => showBase() });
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
// La mesure ignore la sauvegarde : des outils améliorés la fausseraient.
const progress = measuring ? new Progress(null) : new Progress();
const equipment = new Equipment(TOOLS, (id) => progress.upgradeLevel(id));
const moneyDisplay = new MoneyDisplay(progress);
const job = new Job(progress);
job.onComplete(({ pay }) => moneyDisplay.showGain(pay));
const refreshShadows = () => { renderer.shadowMap.needsUpdate = true; };
const collecting = new Collecting({
  scene, camera, world, hud, anisotropy, equipment, refreshShadows,
  onDone: (elements) => job.complete('litter', elements),
});
const hunt = new Hunt({
  scene, camera, world, hud, progress, refreshShadows,
  onFound: (find) => {
    const { isNew, pay } = collectFind(find, progress, job);
    moneyDisplay.showGain(pay);
    showFind(find, isNew);
  },
  random: measuring ? () => 0 : Math.random, // La mesure cache toujours le même objet au même endroit.
});
createSkyline(scene, anisotropy);
const cleaning = new Cleaning({
  scene, camera, world, hud, player, equipment, sounds,
  onDone: (elements) => job.complete('stains', elements),
});

// Une fonctionnalité du jeu : reset() en début de contrat, update(dt, input) quand on joue et, au besoin,
// animate(dt) hors pause et stop() quand la partie s'arrête. Un système qui fait le travail d'un contrat
// a aussi `task`, load(éléments) et `done`, vrai quand tout est fini : voir contracts/tasks/index.js.
// Le joueur passe en premier : la visée des autres dépend de sa position.
const systems = [
  player,
  cleaning,
  collecting,
  hunt, // Après `collecting` : son message pour la touche E passe devant.
  job,
];

// La ville ne bouge pas : on ne recalcule les ombres que si un détritus disparaît ou revient.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

let state = 'base'; // base (entre deux contrats), playing, paused, won
let accepted = null; // Contrat choisi, qui commence dès que la souris est capturée.

const input = new Input({
  active: () => state === 'playing' && !measuring,
  onLook: (dx, dy) => player.look(dx, dy),
  onCrouch: () => player.crouch.toggle(),
  onJump: () => player.jump.press(),
  onSelectTool: (index) => cleaning.selectTool(index),
  onCycleTool: (step) => cleaning.cycleTool(step),
  onInteract: () => hunt.interact() || collecting.interact(),
});

function startContract(contract) {
  loadTasks(contract, systems);
  hunt.load(contract);
  job.contract = contract;
  reset();
}

function reset() {
  for (const system of systems) system.reset();
}

/** Fin ou pause de la partie : plus aucune touche ni aucun effet en cours. */
function stopPlaying(nextState) {
  state = nextState;
  input.release();
  for (const system of systems) system.stop?.();
  sounds.setPlaying(false);
}

/** Entre deux contrats : au démarrage, après la paie et quand le joueur quitte un contrat. */
function showBase() {
  state = 'base';
  hud.showMenu({
    title: 'Clean Up Crew',
    text: 'Choisissez un contrat. Chaque tache nettoyée et chaque détritus jeté rapporte de l’argent.',
    content: element('div', {}, createContractMenu(progress, accept), createCollection(progress)),
    controls: true,
  });
}

function accept(contract) {
  accepted = contract;
  play();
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
    if (accepted) startContract(accepted);
    accepted = null;
    state = 'playing';
    sounds.setPlaying(true);
    hud.showGame();
  } else if (state === 'playing') {
    stopPlaying('paused');
    hud.showMenu({ title: 'Pause', text: 'Il reste du nettoyage à faire. L’argent déjà gagné est à vous, même si vous quittez le contrat.', button: 'Reprendre', controls: true, quit: true });
  }
});

function win() {
  stopPlaying('won');
  document.exitPointerLock();
  const result = job.finish();
  hud.showMenu({
    title: 'Contrat terminé !',
    text: `${result.contract.title}, en ${formatTime(result.seconds)}.`,
    content: createPaySummary(result, progress.money),
    button: 'Retour aux contrats',
  });
}

function updateGame(dt) {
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
player.reset();
showBase();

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
    startContract(findContract('moyen'));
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
  window.__game = { THREE, renderer, scene, camera, litter: collecting.litter, hunt, world, sounds, progress, cleaning, player, accept, state: () => state };
}
