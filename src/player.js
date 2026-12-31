import { moveWithCollisions } from './collision.js';
import { Crouch } from './crouch.js';
import { Jump } from './jump.js';

const EYE_HEIGHT = 1.65;
const RADIUS = 0.4;
const WALK_SPEED = 4.5;
const RUN_SPEED = 7.5;
const CROUCH_SPEED = 2.2;
const MAX_PITCH = 1.5;

/** Le joueur : regard, marche, saut et accroupissement. Il déplace la caméra. */
export class Player {
  /** `place` : lieu de départ, voir `enter`. */
  constructor(camera, place) {
    this.camera = camera;
    this.enter(place);
    this.crouch = new Crouch();
    this.jump = new Jump();
    this.walking = false; // Marche en touchant le sol.
  }

  /** Change de lieu. `colliders` : ses obstacles. `start` : point de départ { x, z, yaw }. */
  enter({ colliders, start }) {
    this.colliders = colliders;
    this.start = start;
  }

  look(dx, dy) {
    const { rotation } = this.camera;
    rotation.y -= dx;
    rotation.x = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, rotation.x - dy));
  }

  reset() {
    this.crouch.reset();
    this.jump.reset();
    const { x, z, yaw } = this.start;
    this.camera.position.set(x, EYE_HEIGHT, z);
    this.camera.rotation.set(-0.08, yaw, 0);
  }

  update(dt, input) {
    const { camera, crouch, jump } = this;
    const { x, y } = input.direction;
    const standingSpeed = input.running ? RUN_SPEED : WALK_SPEED;
    const step = (crouch.active ? CROUCH_SPEED : standingSpeed) * dt;
    const sin = Math.sin(camera.rotation.y);
    const cos = Math.cos(camera.rotation.y);
    moveWithCollisions(camera.position, (x * cos - y * sin) * step, (-x * sin - y * cos) * step, RADIUS, this.colliders);
    crouch.update(dt);
    jump.update(dt);
    camera.position.y = EYE_HEIGHT + jump.height - crouch.drop;
    this.walking = (x !== 0 || y !== 0) && jump.grounded;
  }
}
