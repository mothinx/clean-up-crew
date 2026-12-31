import * as THREE from 'three';
import { createToolModels } from './toolModels.js';
import { createReflections } from './toolTextures.js';

/** rate : alpha effacé par seconde sur une tache adaptée. slowRate : sur les autres. */
export const TOOLS = [
  { id: 'washer', name: 'Nettoyeur haute pression', short: 'Haute pression', reach: 9, radius: 0.34, rate: 1500, slowRate: 230 },
  { id: 'broom', name: 'Balai', short: 'Balai', reach: 3.4, radius: 0.5, rate: 1100, slowRate: 170 },
  { id: 'mop', name: 'Serpillière', short: 'Serpillière', reach: 3.4, radius: 0.45, rate: 1100, slowRate: 170 },
];

const SUN = [-14, 26, 12]; // Même direction que le soleil de la ville (world.js).
const UP = new THREE.Vector3(0, 1, 0);
// Main du joueur, hors de l'écran : le manche du balai et de la serpillière part vers elle.
const HAND = new THREE.Vector3(0.5, -0.62, 0.1);
const REST_HEAD = new THREE.Vector3(0.42, -0.42, -1.5);
const REST_TURN = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, 0.3, 0));
const WASHER_GRIP = new THREE.Vector3(0.25, -0.215, -0.42);
// Plus près, la tête du balai cacherait tout l'écran.
const MIN_CONTACT = 1.1;

/** Rapproche `from` de `to` à la même vitesse quelle que soit la fréquence d'affichage. */
const damp = (from, to, speed, dt) => from + (to - from) * (1 - Math.exp(-speed * dt));

/** Outil tenu en main, rendu dans sa propre scène pour ne jamais traverser les murs. */
export class ToolView {
  #tan = 1; // Rapport entre le champ de vision des outils et celui de la ville.
  #cameraInverse = new THREE.Quaternion();
  #point = new THREE.Vector3();
  #normal = new THREE.Vector3();
  #x = new THREE.Vector3();
  #z = new THREE.Vector3();
  #basis = new THREE.Matrix4();
  #turn = new THREE.Quaternion();
  #contact = { point: new THREE.Vector3(), turn: new THREE.Quaternion() };
  #look = null;
  #sway = new THREE.Vector2();
  #lean = new THREE.Vector2();
  #walk = 0;

  constructor(aspect) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.01, 10);
    this.scene.environment = createReflections();
    this.scene.environmentIntensity = 0.75;
    // Le ciel tourne à l'inverse du joueur : lumière et reflets restent fixes par rapport à la ville.
    this.sky = new THREE.Group();
    const sun = new THREE.DirectionalLight(0xfff3e2, 2);
    sun.position.set(...SUN);
    this.sky.add(new THREE.HemisphereLight(0xdfe6ec, 0x6d6a64, 1.1), sun);
    this.scene.add(this.sky);

    this.models = createToolModels();
    this.groups = TOOLS.map(({ id }) => this.models[id].group);
    this.scene.add(...this.groups);
    for (const { fibers } of [this.models.broom, this.models.mop]) fibers.matrixAutoUpdate = false;
    this.time = 0;
    this.select(0);
  }

  select(index) {
    this.index = index;
    this.raise = 0;
    this.engage = 0; // 0 : porté, 1 : posé sur la surface (ou gâchette pressée)
    this.stroke = 0;
    this.#look = null;
    this.#lean.set(0, 0);
    this.groups.forEach((group, i) => { group.visible = i === index; });
  }

  /** Position de la buse dans la ville, alignée à l'écran avec le modèle malgré les deux champs de vision. */
  nozzlePosition(camera, result) {
    this.#syncFov(camera);
    this.models.washer.nozzle.getWorldPosition(result);
    result.x /= this.#tan;
    result.y /= this.#tan;
    return camera.localToWorld(result);
  }

  #syncFov(camera) {
    this.#tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  }

  /** `target` : point visé { point, normal } dans la ville, ou null. */
  update(dt, { using, moving, camera, target }) {
    this.time += dt;
    this.raise = Math.min(1, this.raise + dt * 3.5);
    this.#walk = damp(this.#walk, moving ? 1 : 0, 8, dt);
    this.#syncFov(camera);
    this.#cameraInverse.copy(camera.quaternion).invert();
    this.sky.quaternion.copy(this.#cameraInverse);
    this.scene.environmentRotation.setFromQuaternion(this.#cameraInverse);
    this.#updateSway(dt, camera);

    if (TOOLS[this.index].id === 'washer') this.#updateWasher(dt, using);
    else this.#updateHead(dt, using ? target : null, using, camera);
  }

  // L'outil traîne un peu derrière le regard, comme un objet lourd.
  #updateSway(dt, camera) {
    const { x, y } = camera.rotation;
    this.#look ??= { x, y };
    const limit = (value) => Math.max(-0.09, Math.min(0.09, value));
    const speed = dt > 0 ? 0.03 / dt : 0;
    this.#sway.x = damp(this.#sway.x, limit((y - this.#look.y) * speed), 9, dt);
    this.#sway.y = damp(this.#sway.y, limit((x - this.#look.x) * speed), 9, dt);
    this.#look.x = x;
    this.#look.y = y;
  }

  // Balancement de la marche, plus descente et montée quand on change d'outil.
  #carry(position) {
    const lowered = (1 - this.raise) ** 3;
    position.x += Math.sin(this.time * 4.7) * 0.009 * this.#walk - this.#sway.x * 0.3;
    position.y += (Math.abs(Math.cos(this.time * 4.7)) - 0.6) * 0.012 * this.#walk + Math.sin(this.time * 1.6) * 0.0025 - lowered * 0.5;
  }

  #updateWasher(dt, using) {
    this.engage = damp(this.engage, using ? 1 : 0, using ? 22 : 10, dt);
    const { group } = this.models.washer;
    const lowered = (1 - this.raise) ** 3;
    // Recul et vibration de la pompe, sans saccades aléatoires.
    const shake = this.engage * 0.0016;
    group.position.copy(WASHER_GRIP);
    this.#carry(group.position);
    group.position.x += Math.sin(this.time * 97) * shake;
    group.position.y += Math.sin(this.time * 121 + 1) * shake;
    group.position.z += this.engage * 0.035;
    group.rotation.set(
      0.1 + this.engage * 0.02 + this.#sway.y - lowered * 0.9 + Math.sin(this.time * 83) * shake,
      0.17 + this.#sway.x + Math.sin(this.time * 71) * shake,
      -0.05,
    );
  }

  #updateHead(dt, target, using, camera) {
    const { group, handle, fibers, root } = this.models[TOOLS[this.index].id];
    const mop = this.index === 2;
    const contact = this.#contact;

    if (target) {
      const landed = this.engage > 0.05;
      this.#aim(target, camera);
      if (landed) {
        contact.point.lerp(this.#point, 1 - Math.exp(-30 * dt));
        contact.turn.slerp(this.#turn, 1 - Math.exp(-14 * dt));
      } else {
        contact.point.copy(this.#point);
        contact.turn.copy(this.#turn);
      }
    }
    this.engage = damp(this.engage, target ? 1 : 0, 12, dt);
    this.stroke = using ? this.stroke + dt * (mop ? 6 : 8.5) : 0;

    group.position.copy(REST_HEAD);
    this.#carry(group.position);
    group.position.lerp(contact.point, this.engage);
    group.quaternion.copy(REST_TURN).slerp(contact.turn, this.engage);

    // Balai : on tire vers soi, puis on relève la tête pour repartir. Serpillière : un huit.
    let lean = 0;
    let slide = 0;
    if (using) {
      const wave = Math.sin(this.stroke);
      const speed = Math.cos(this.stroke);
      if (mop) {
        group.translateX(wave * 0.2);
        group.translateZ(Math.sin(this.stroke * 2) * 0.07);
        slide = -speed * 0.9;
        lean = -Math.cos(this.stroke * 2) * 0.4;
      } else {
        group.translateX(Math.sin(this.stroke * 0.31) * 0.07);
        group.translateZ(0.05 + wave * 0.15);
        const lift = Math.max(0, -speed);
        group.translateY(lift * 0.05);
        lean = speed > 0 ? -speed * 0.45 : lift * 0.2;
      }
    }
    // Les fibres suivent avec du retard et reviennent en place.
    this.#lean.x = damp(this.#lean.x, slide, 14, dt);
    this.#lean.y = damp(this.#lean.y, lean, 14, dt);
    // En l'air, les franges de la serpillière pendent au lieu de s'étaler.
    const droop = mop ? 1 - this.engage : 0;
    const width = 1 - droop * 0.42;
    fibers.matrix.set(
      width, -this.#lean.x, 0, 0,
      0, 1 + droop * 1.2, 0, root,
      0, -this.#lean.y, width, 0,
      0, 0, 0, 1,
    );
    fibers.matrixWorldNeedsUpdate = true;

    // Le manche relie la tête à la main, quelle que soit l'inclinaison de la tête.
    group.updateMatrixWorld();
    group.worldToLocal(this.#x.copy(HAND)).sub(handle.position).normalize();
    handle.quaternion.setFromUnitVectors(UP, this.#x);
  }

  // Convertit le point visé dans l'espace de la caméra des outils.
  #aim(target, camera) {
    const point = camera.worldToLocal(this.#point.copy(target.point));
    const distance = point.length();
    if (distance < MIN_CONTACT) point.multiplyScalar(MIN_CONTACT / distance);
    point.x *= this.#tan;
    point.y *= this.#tan;

    const normal = this.#normal.copy(target.normal).applyQuaternion(this.#cameraInverse);
    normal.x /= this.#tan;
    normal.y /= this.#tan;
    normal.normalize();
    // La tête reste parallèle à l'horizon de l'écran.
    this.#x.set(1, 0, 0).addScaledVector(normal, -normal.x);
    if (this.#x.lengthSq() < 1e-4) this.#x.set(0, 0, 1);
    this.#x.normalize();
    this.#z.crossVectors(this.#x, normal);
    this.#turn.setFromRotationMatrix(this.#basis.makeBasis(this.#x, normal, this.#z));
  }
}
