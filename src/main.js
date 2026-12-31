import * as THREE from 'three';
import { Sounds } from './audio.js';
import { moveWithCollisions } from './collision.js';
import { Crouch } from './crouch.js';
import { Effects } from './effects.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { BAG_SIZE, Litter } from './litter.js';
import { createLitterMaterial } from './litterModels.js';
import { Jump } from './jump.js';
import { createSkyline } from './skyline.js';
import { createStains } from './stains.js';
import { TOOLS, ToolView } from './tools.js';
import { createWorld } from './world.js';

const EYE_HEIGHT = 1.65;
const PLAYER_RADIUS = 0.4;
const WALK_SPEED = 4.5;
const RUN_SPEED = 7.5;
const CROUCH_SPEED = 2.2;
const MAX_PITCH = 1.5;
const FINDER_FROM = 3;

const hud = new Hud(() => play());
const canvas = document.getElementById('game');
const sounds = new Sounds();
const volume = document.getElementById('volume');
volume.value = sounds.volume;
volume.addEventListener('input', () => sounds.setVolume(volume.valueAsNumber));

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
const litter = new Litter(scene, world, createLitterMaterial(anisotropy));
createSkyline(scene, anisotropy);
const stains = createStains(scene);
const toolView = new ToolView(1);
const effects = new Effects(scene);
const crouch = new Crouch();
const jump = new Jump();

// La ville ne bouge pas : on ne recalcule les ombres que si un détritus disparaît ou revient.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

const params = new URLSearchParams(location.search);
const measuring = params.has('perf'); // ?perf : mesure de performance, voir perf.js

let state = 'menu'; // menu, playing, paused, won
let elapsed = 0;
let toolIndex = 0;

const input = new Input({
  active: () => state === 'playing' && !measuring,
  onLook(dx, dy) {
    camera.rotation.y -= dx;
    camera.rotation.x = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, camera.rotation.x - dy));
  },
  onCrouch: () => crouch.toggle(),
  onJump: () => jump.press(),
  onSelectTool: selectTool,
  onCycleTool: (step) => selectTool((toolIndex + step + TOOLS.length) % TOOLS.length),
  onInteract() {
    litter.interact(camera);
  },
});

function selectTool(index) {
  if (index !== toolIndex) toolView.select(index);
  toolIndex = index;
  effects.stop();
  hud.setTool(index);
}

function reset() {
  elapsed = 0;
  for (const stain of stains) stain.reset();
  litter.reset();
  renderer.shadowMap.needsUpdate = true;
  crouch.reset();
  jump.reset();
  camera.position.set(-21, EYE_HEIGHT, 0);
  camera.rotation.set(-0.08, -Math.PI / 2, 0);
  selectTool(0);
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
    state = 'paused';
    sounds.setPlaying(false);
    input.release();
    effects.stop();
    hud.showPause();
  }
});

function win() {
  state = 'won';
  sounds.setPlaying(false);
  input.release();
  effects.stop();
  document.exitPointerLock();
  hud.showVictory(elapsed, stains.length, litter.total);
}

const raycaster = new THREE.Raycaster();
const center = new THREE.Vector2();
const hit = { point: new THREE.Vector3(), normal: new THREE.Vector3(), distance: 0 };

function aim(reach) {
  camera.updateMatrixWorld();
  raycaster.setFromCamera(center, camera);
  raycaster.far = reach;
  const [first] = raycaster.intersectObjects(world.meshes, false);
  if (!first) return null;
  hit.point.copy(first.point);
  hit.normal.copy(first.face.normal);
  hit.distance = first.distance;
  return hit;
}

function movePlayer(dt) {
  const { x, y } = input.direction;
  const standingSpeed = input.running ? RUN_SPEED : WALK_SPEED;
  const step = (crouch.active ? CROUCH_SPEED : standingSpeed) * dt;
  const sin = Math.sin(camera.rotation.y);
  const cos = Math.cos(camera.rotation.y);
  moveWithCollisions(camera.position, (x * cos - y * sin) * step, (-x * sin - y * cos) * step, PLAYER_RADIUS, world.colliders);
  crouch.update(dt);
  jump.update(dt);
  camera.position.y = EYE_HEIGHT + jump.height - crouch.drop;
  return x !== 0 || y !== 0;
}

function nearest(positions) {
  let best = { distance: Infinity };
  for (const position of positions) {
    const dx = position.x - camera.position.x;
    const dz = position.z - camera.position.z;
    const distance = Math.hypot(dx, dz);
    // Angle à l'écran : 0 = devant, positif = à droite.
    if (distance < best.distance) best = { distance, angle: Math.atan2(dx, -dz) + camera.rotation.y };
  }
  return best;
}

function nearestStain(dirty) {
  if (dirty.length === 0 || dirty.length > FINDER_FROM) return null;
  return nearest(dirty.map(({ mesh }) => mesh.position));
}

/** Guide vers les derniers détritus, ou vers une zone de déchets quand il faut vider le sac. */
function litterFinder() {
  const { bag, onGround } = litter;
  const canPick = onGround.length > 0 && bag.length < BAG_SIZE;
  if (canPick && onGround.length <= FINDER_FROM) return { label: 'Détritus', ...nearest(onGround.map(({ position }) => position)) };
  if (bag.length > 0) return { label: 'Zone de déchets', ...nearest(litter.bins.map(({ position }) => position)) };
  return null;
}

function updateGame(dt) {
  elapsed += dt;
  const moving = movePlayer(dt);
  const tool = TOOLS[toolIndex];
  const target = aim(tool.reach);

  if (input.using) {
    effects.use(dt, tool.id, camera, target, tool.reach);
    if (target) {
      for (const stain of stains) {
        const rate = stain.type.tool === tool.id ? tool.rate : tool.slowRate;
        stain.scrub(target.point, tool.radius, rate * dt);
      }
    }
  } else {
    effects.stop();
  }

  // Le jet s'entend même dans le vide, le balai et la serpillière seulement au contact.
  sounds.setTool(input.using && (target || tool.id === 'washer') ? tool.id : null);

  const dirty = stains.filter((stain) => !stain.clean);
  toolView.update(dt, input.using, moving && jump.grounded);
  hud.setProgress(dirty.length, stains.length);
  const aimed = target && stains.find((stain) => stain.contains(target.point));
  hud.setHint(aimed, tool);
  hud.setStainProgress(aimed);
  hud.setFinder(nearestStain(dirty));
  hud.setLitter(litter, litterFinder());
  hud.setAction(litter.aim(camera), litter.bag.length);
  if (dirty.length === 0 && litter.left === 0) win();
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  for (const view of [camera, toolView.camera]) {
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
    for (const stain of stains) stain.update(dt);
    if (litter.update(dt)) renderer.shadowMap.needsUpdate = true;
    effects.update(dt);
  }

  renderer.clear();
  renderer.render(scene, camera);
  if (state === 'playing' || state === 'paused') {
    renderer.clearDepth();
    renderer.render(toolView.scene, toolView.camera);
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
  window.__game = { THREE, renderer, scene, camera, stains, litter, world, sounds, state: () => state };
}
