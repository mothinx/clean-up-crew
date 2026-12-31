import * as THREE from 'three';
import { findTarget } from '../litterRules.js';
import { FINDS, chooseFind, pick } from './index.js';

const REACH = 3.2;
const FLIGHT_SECONDS = 0.6;
const GLINT_EVERY = 2.6; // Secondes entre deux reflets.
const GLINT_SECONDS = 0.7;
const GLINT_SIZE = 0.03; // Par mètre de distance : il se voit aussi bien de loin.

/** Étoile à quatre branches, tournée vers +Z. */
function createGlint() {
  const star = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 ? 0.12 : 1;
    star.lineTo(Math.cos((i * Math.PI) / 4) * radius, Math.sin((i * Math.PI) / 4) * radius);
  }
  const material = new THREE.MeshBasicMaterial({ color: 0xfff3c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  return new THREE.Mesh(new THREE.ShapeGeometry(star), material);
}

/** L'objet rare du contrat : le cacher, le faire briller, le ramasser. Il ne compte pas pour finir le contrat. */
export class Hunt {
  #direction = new THREE.Vector3();
  #from = new THREE.Vector3();
  #hand = new THREE.Vector3();

  /**
   * `refreshShadows` : à appeler quand l'objet apparaît ou disparaît. `onFound(find)` : le joueur vient de le ramasser.
   * `random` : tirage de l'objet et de sa cachette.
   */
  constructor({ camera, hud, progress, refreshShadows, onFound, random = Math.random }) {
    Object.assign(this, { camera, hud, progress, refreshShadows, onFound, random });
    this.spots = [];
    this.target = null; // Objet encore caché : { find, position, radius }.
    this.models = new Map(FINDS.map((find) => [find, find.build()]));
    this.mesh = new THREE.Mesh(this.models.get(FINDS[0]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.3 }));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.glint = createGlint();
    this.mesh.visible = this.glint.visible = false;
  }

  enter({ scene, colliders, groundHeight }) {
    scene.add(this.mesh, this.glint);
    Object.assign(this, { colliders, groundHeight });
  }

  load({ hidingSpots = [] }) {
    this.spots = hidingSpots;
  }

  reset() {
    this.time = 0;
    this.flight = null;
    this.target = this.spots.length ? this.#hide(chooseFind(this.progress, this.random), pick(this.spots, this.random)) : null;
    this.mesh.visible = this.target !== null;
    this.glint.visible = false;
    this.refreshShadows();
  }

  #hide(find, [x, z]) {
    const geometry = this.models.get(find);
    const size = geometry.boundingBox.getSize(new THREE.Vector3());
    this.mesh.geometry = geometry;
    const ground = this.groundHeight(x, z);
    this.mesh.position.set(x, ground, z);
    this.mesh.rotation.set(0, Math.atan2(-x, -z), 0); // Tourné vers le milieu du lieu.
    this.mesh.scale.setScalar(1);
    this.glint.position.set(x, ground + size.y + 0.1, z);
    return { find, position: this.mesh.position.clone().setY(ground + size.y / 2), radius: Math.max(size.x, size.y, size.z) / 2 + 0.2 };
  }

  /** L'objet visé et à portée, ou null. */
  aim() {
    if (!this.target) return null;
    this.camera.getWorldDirection(this.#direction);
    return findTarget(this.camera.position, this.#direction, [this.target], REACH, this.colliders);
  }

  /** Touche E. Renvoie vrai si l'objet a été ramassé. */
  interact() {
    const target = this.aim();
    if (!target) return false;
    this.target = null;
    this.glint.visible = false;
    this.#from.copy(this.mesh.position);
    this.flight = 0;
    this.onFound(target.find);
    return true;
  }

  update() {
    if (this.aim()) this.hud.setAction({ action: 'find' });
  }

  animate(dt) {
    this.time += dt;
    if (this.flight !== null) this.#fly(dt);
    if (this.target) this.#shine();
  }

  #shine() {
    const t = (this.time % GLINT_EVERY) / GLINT_SECONDS;
    this.glint.visible = t < 1;
    if (t >= 1) return;
    this.glint.quaternion.copy(this.camera.quaternion);
    this.glint.rotateZ(t * 0.8);
    this.glint.scale.setScalar(this.camera.position.distanceTo(this.glint.position) * GLINT_SIZE * Math.sin(t * Math.PI));
  }

  /** L'objet monte vers le joueur en tournant sur lui-même. */
  #fly(dt) {
    this.flight += dt;
    const t = this.flight / FLIGHT_SECONDS;
    if (t >= 1) {
      this.flight = null;
      this.mesh.visible = false;
      this.refreshShadows();
      return;
    }
    this.camera.getWorldDirection(this.#direction);
    this.#hand.copy(this.camera.position).addScaledVector(this.#direction, 0.7);
    this.mesh.position.lerpVectors(this.#from, this.#hand, t * t * (3 - 2 * t));
    this.mesh.rotation.y += dt * 7;
    this.mesh.scale.setScalar(1 - 0.75 * t * t);
  }
}
