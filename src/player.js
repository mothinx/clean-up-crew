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
  constructor(camera, colliders) {
    this.camera = camera;
    this.colliders = colliders;
    this.crouch = new Crouch();
    this.jump = new Jump();
    this.walking = false; // Marche en touchant le sol.
  }

  look(dx, dy) {
    const { rotation } = this.camera;
    rotation.y -= dx;
    rotation.x = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, rotation.x - dy));
  }

  reset() {
    this.crouch.reset();
    this.jump.reset();
    this.camera.position.set(-21, EYE_HEIGHT, 0);
    this.camera.rotation.set(-0.08, -Math.PI / 2, 0);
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
