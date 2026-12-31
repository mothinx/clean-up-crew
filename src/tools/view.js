import * as THREE from 'three';
import { createRandom } from '../random.js';
import { TOOLS } from './index.js';
import { createToolMaterials } from './materials.js';
import { createReflections } from './textures.js';

const SUN = [-14, 26, 12]; // Même direction que le soleil de la ville (street.js).
const UP = new THREE.Vector3(0, 1, 0);
// Main du joueur, hors de l'écran : le manche du balai et de la serpillière part vers elle.
const HAND = new THREE.Vector3(0.5, -0.62, 0.1);
const REST_HEAD = new THREE.Vector3(0.42, -0.42, -1.5);
const REST_TURN = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, 0.3, 0));
const GUN_GRIP = new THREE.Vector3(0.25, -0.215, -0.42);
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
  #leanGoal = new THREE.Vector2();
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

    const materials = createToolMaterials();
    const random = createRandom(33);
    this.models = TOOLS.map((tool) => tool.build(materials, random));
    for (const { group, fibers } of this.models) {
      this.scene.add(group);
      if (fibers) fibers.matrixAutoUpdate = false;
    }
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
    this.models.forEach(({ group }, i) => { group.visible = i === index; });
  }

  /**
   * Position de la buse dans la ville, ou null si l'outil n'en a pas.
   * Elle reste alignée à l'écran avec le modèle malgré les deux champs de vision.
   */
  nozzlePosition(camera, result) {
    const { nozzle } = this.models[this.index];
    if (!nozzle) return null;
    this.#syncFov(camera);
    nozzle.getWorldPosition(result);
    result.x /= this.#tan;
    result.y /= this.#tan;
    return camera.localToWorld(result);
  }

  #syncFov(camera) {
    this.#tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  }

  /** `tool` : l'outil en main avec ses upgrades ; `width` élargit sa tête. `target` : point visé { point, normal } dans la ville, ou null. */
  update(dt, { tool, using, moving, camera, target }) {
    this.time += dt;
    this.raise = Math.min(1, this.raise + dt * 3.5);
    this.#walk = damp(this.#walk, moving ? 1 : 0, 8, dt);
    this.#syncFov(camera);
    this.#cameraInverse.copy(camera.quaternion).invert();
    this.sky.quaternion.copy(this.#cameraInverse);
    this.scene.environmentRotation.setFromQuaternion(this.#cameraInverse);
    this.#updateSway(dt, camera);

    const model = this.models[this.index];
    if (model.nozzle) this.#updateGun(dt, model, using);
    else this.#updateHead(dt, model, tool, using ? target : null, using, camera);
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

  #updateGun(dt, { group }, using) {
    this.engage = damp(this.engage, using ? 1 : 0, using ? 22 : 10, dt);
    const lowered = (1 - this.raise) ** 3;
    // Recul et vibration de la pompe, sans saccades aléatoires.
    const shake = this.engage * 0.0016;
    group.position.copy(GUN_GRIP);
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

  #updateHead(dt, { group, handle, fibers, root }, tool, target, using, camera) {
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
    this.stroke = using ? this.stroke + dt * tool.strokeSpeed : 0;

    group.scale.setScalar(tool.width);
    handle.scale.setScalar(1 / tool.width); // Le manche garde sa taille.
    group.position.copy(REST_HEAD);
    this.#carry(group.position);
    group.position.lerp(contact.point, this.engage);
    group.quaternion.copy(REST_TURN).slerp(contact.turn, this.engage);

    const lean = this.#leanGoal.set(0, 0);
    if (using) tool.stroke(group, this.stroke, lean);
    // Les fibres suivent avec du retard et reviennent en place.
    this.#lean.x = damp(this.#lean.x, lean.x, 14, dt);
    this.#lean.y = damp(this.#lean.y, lean.y, 14, dt);
    const droop = tool.droop ? 1 - this.engage : 0;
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
