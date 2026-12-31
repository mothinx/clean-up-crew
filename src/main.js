import * as THREE from 'three';
import { Sounds } from './audio.js';
import { Base } from './base/base.js';
import { Cleaning } from './cleaning.js';
import { Collecting } from './collecting.js';
import { CONTRACTS, findContract } from './contracts/index.js';
import { Job } from './contracts/job.js';
import { createPaySummary } from './contracts/summary.js';
import { loadTasks } from './contracts/tasks/index.js';
import { createCollection, showFind } from './finds/display.js';
import { Hunt } from './finds/hunt.js';
import { collectFind } from './finds/index.js';
import { fadeIn } from './fade.js';
import { Hud, formatTime } from './hud.js';
import { Input } from './input.js';
import { MoneyDisplay } from './money.js';
import { placeOf } from './places/index.js';
import { Worlds } from './places/worlds.js';
import { Player } from './player.js';
import { Progress } from './progress.js';
import { Reviving } from './revival/index.js';
import { REWARDS, rewardSounds } from './rewards.js';
import { WishDisplay } from './tips/wishList.js';
import { TOOLS } from './tools/index.js';
import { Equipment } from './upgrades/equipment.js';
import { createVolumeControl } from './volume.js';

const params = new URLSearchParams(location.search);
const measuring = params.has('perf'); // ?perf : mesure de performance, voir perf.js

const hud = new Hud({
  onButton: () => {
    if (state === 'won') showBase();
    play();
  },
  onQuit: () => {
    showBase();
    play();
  },
});
const canvas = document.getElementById('game');
const sounds = new Sounds([...TOOLS.map(({ sound }) => sound), ...rewardSounds()]);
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

const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 500);
camera.rotation.order = 'YXZ';

const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const worlds = new Worlds(anisotropy);
const { city } = worlds;
const player = new Player(camera, city);
// La mesure ignore la sauvegarde : des outils améliorés la fausseraient.
const progress = measuring ? new Progress(null) : new Progress();
const equipment = new Equipment(TOOLS, (id) => progress.upgradeLevel(id));
const moneyDisplay = new MoneyDisplay(progress);
const wishDisplay = new WishDisplay();
const job = new Job(progress);
job.onComplete(({ pay }) => moneyDisplay.showGain(pay));
for (const { listen } of REWARDS) listen({ job, progress }, (sound) => sounds.playOnce(sound));
const refreshShadows = () => { renderer.shadowMap.needsUpdate = true; };
const collecting = new Collecting({
  camera, hud, anisotropy, equipment, refreshShadows,
  onDone: (elements) => job.complete('litter', elements),
});
const hunt = new Hunt({
  camera, hud, progress, refreshShadows,
  onFound: (find) => {
    const { isNew, pay } = collectFind(find, progress, job);
    moneyDisplay.showGain(pay);
    showFind(find, isNew);
  },
  random: measuring ? () => 0 : Math.random, // La mesure cache toujours le même objet au même endroit.
});
const cleaning = new Cleaning({
  camera, hud, player, equipment, sounds,
  onDone: (elements) => job.complete('stains', elements),
});

const base = new Base({
  camera, city: city.scene, skyline: worlds.skyline, materials: city.materials, anisotropy, progress,
  accept: (contract) => startContract(contract),
});

// Une fonctionnalité du jeu : reset() en arrivant dans un lieu, update(dt, input) quand on joue et, au besoin,
// enter(lieu) avant ce reset(), animate(dt) hors pause, stop() quand la partie s'arrête, leave() quand on quitte
// le lieu, interact() (vrai si la touche E a servi), selectTool(index) et cycleTool(pas) pour les touches.
// Un système qui fait le travail d'un contrat a aussi `task`, load(éléments) et `done`, vrai quand tout est fini : voir contracts/tasks/index.js.
// Le joueur passe en premier : la visée des autres dépend de sa position.
const workSystems = [
  player,
  cleaning,
  collecting,
  hunt, // Après `collecting` : son message pour la touche E passe devant.
  job,
  new Reviving(camera, () => workSystems), // Après ceux qui posent les taches et les détritus.
];

// Un lieu : { scene, colliders, start: { x, z, yaw }, systems, hands }. `hands` est l'outil en main, s'il y en a un.
// Ceux des contrats ont aussi ce que décrit places/index.js. Seul le lieu où l'on est calcule et s'affiche.
const home = { ...base.place, systems: [player, base] };
const workplace = (contract) => ({ ...worlds.of(contract), hands: cleaning.toolView, systems: workSystems });
let place = home;

// La ville ne bouge pas : on ne recalcule les ombres que si un détritus disparaît ou revient.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

let state = 'menu'; // menu, playing, paused, won

const input = new Input({
  active: () => state === 'playing' && !measuring,
  onLook: (dx, dy) => player.look(dx, dy),
  onCrouch: () => player.crouch.toggle(),
  onJump: () => player.jump.press(),
  onSelectTool: (index) => tellSystems('selectTool', index),
  onCycleTool: (step) => tellSystems('cycleTool', step),
  // Un seul système répond à E : le dernier de la liste, dont le message passe aussi devant.
  onInteract: () => place.systems.findLast((system) => system.interact?.()),
});

/** Appelle `action` sur les fonctionnalités du lieu qui la proposent. */
function tellSystems(action, ...values) {
  for (const system of place.systems) system[action]?.(...values);
}

/** Change de lieu. `contract` : le travail à y faire, s'il y en a un. */
function goTo(next, contract) {
  tellSystems('leave');
  place = next;
  wishDisplay.show(contract);
  tellSystems('enter', place);
  if (contract) {
    loadTasks(contract, place.systems);
    hunt.load(contract);
    job.contract = contract;
  }
  reset();
  renderer.shadowMap.needsUpdate = true;
  fadeIn();
}

const startContract = (contract) => goTo(workplace(contract), contract);

const reset = () => tellSystems('reset');

/** Fin ou pause de la partie : plus aucune touche ni aucun effet en cours. */
function stopPlaying(nextState) {
  state = nextState;
  input.release();
  tellSystems('stop');
  sounds.setPlaying(false);
}

/** Entre deux contrats : au démarrage, après la paie et quand le joueur quitte un contrat. */
function showBase() {
  goTo(home);
  state = 'menu';
  hud.showMenu({
    title: 'Clean Up Crew',
    text: 'Choisissez un contrat sur la porte du van, nettoyez le quartier, puis dépensez votre paie dans le magasin d’équipement.',
    content: createCollection(progress),
    button: 'Jouer',
    controls: true,
  });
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
    state = 'playing';
    sounds.setPlaying(true);
    hud.showGame();
  } else if (state === 'playing') {
    stopPlaying('paused');
    const working = place !== home;
    hud.showMenu({
      title: 'Pause',
      text: working
        ? 'Il reste du nettoyage à faire. L’argent déjà gagné est à vous, même si vous quittez le contrat.'
        : 'Votre argent et votre matériel sont sauvegardés.',
      button: 'Reprendre',
      controls: true,
      quit: working,
    });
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
    button: 'Retour au van',
  });
}

function updateGame(dt) {
  const { systems } = place;
  for (const system of systems) system.update(dt, input);
  // Un lieu sans objectif, comme la base, ne se termine pas.
  if (systems.some(({ done }) => done) && systems.every(({ done }) => done !== false)) win();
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
showBase();
// Prépare les shaders du quartier pendant le menu : le premier contrat démarre sans à-coup.
if (!measuring) {
  for (const system of [cleaning, collecting, hunt]) system.enter(city);
  renderer.compileAsync(city.scene, camera);
}

let previous = performance.now();
function frame(now) {
  // Borné : après un onglet en arrière-plan, on ne traverse pas les murs.
  const dt = Math.max(0, Math.min((now - previous) / 1000, 0.05));
  previous = now;

  if (state === 'playing') updateGame(dt);
  if (state !== 'paused') tellSystems('animate', dt);

  renderer.clear();
  renderer.render(place.scene, camera);
  if (place.hands && (state === 'playing' || state === 'paused')) {
    renderer.clearDepth();
    renderer.render(place.hands.scene, place.hands.camera);
  }
}

if (measuring) {
  import('./perf.js').then(({ runPerf }) => {
    // ?perf&lieu=id mesure un autre lieu que le quartier (voir places/index.js), et lieu=base la base.
    const where = params.get('lieu') ?? 'quartier';
    if (where === 'quartier') startContract(findContract('moyen'));
    else if (where !== 'base') startContract(CONTRACTS.find((contract) => placeOf(contract).id === where));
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
  window.__game = {
    THREE, renderer, camera, progress, litter: collecting.litter, hunt,
    get scene() { return place.scene; },
    get world() { return place; },
    systems: workSystems,
    contracts: CONTRACTS, cleaning, player, sounds, base, startContract, showBase, state: () => state,
  };
}
