// Comment un habitant se promène : il sort de son point de départ, suit son chemin, revient, puis repart. Sans affichage.
const LANE = 0.22; // Chacun tient sa droite, pour se croiser sans se traverser.
const REST = 6; // Secondes passées chez lui entre deux promenades.
const PAUSE = 2.5; // Et au bout du chemin.
const MEET = 1.7; // Le joueur est assez près pour être salué.
const LEAVE = 2.6;
const GREETING = 2.4; // Durée du salut, en secondes.
const TURN = 7;
const STRIDE = 1.6; // Mètres parcourus en deux pas.

const approach = (value, goal, step) => (value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step));

export class Walker {
  #next = 1; // Point visé sur le chemin.
  #direction = 1;
  #wait = 0;
  #greeted = 0;

  /** `path` : [[x, z], ...]. Le premier point doit être caché, derrière une porte par exemple. */
  constructor(path, speed = 1.2) {
    this.path = path;
    this.speed = speed;
    this.reset();
  }

  reset() {
    [[this.x, this.z]] = this.path;
    this.#next = 1;
    this.#direction = 1;
    this.#wait = 0;
    this.#greeted = 0;
    this.meeting = false;
    this.phase = 0; // Avancement du pas, en radians.
    this.swing = 0; // 0 à l'arrêt, 1 en marche.
    this.wave = 0; // 1 quand le bras est levé pour saluer.
    this.heading = this.#headingTo(this.path[1]);
  }

  /** `player` : position du joueur, { x, z }. */
  update(dt, player) {
    const distance = Math.hypot(player.x - this.x, player.z - this.z);
    if (this.meeting ? distance > LEAVE : distance < MEET) {
      this.meeting = !this.meeting;
      this.#greeted = 0;
    }
    if (this.meeting) this.#greet(dt, player);
    else this.#walk(dt);
    const saluting = this.meeting && this.#greeted < GREETING;
    this.wave = approach(this.wave, saluting ? 1 : 0, dt * 3.5);
  }

  #greet(dt, player) {
    this.#greeted += dt;
    this.swing = approach(this.swing, 0, dt * 5);
    this.#turn(Math.atan2(player.x - this.x, player.z - this.z), dt);
  }

  #walk(dt) {
    if (this.#wait > 0) {
      this.#wait -= dt;
      this.swing = approach(this.swing, 0, dt * 5);
      return;
    }
    const [x, z] = this.#lanePoint();
    const dx = x - this.x;
    const dz = z - this.z;
    const distance = Math.hypot(dx, dz);
    const step = this.speed * dt;
    this.swing = approach(this.swing, 1, dt * 5);
    this.phase = (this.phase + (step / STRIDE) * Math.PI * 2) % (Math.PI * 2);
    if (distance > step) {
      this.x += (dx / distance) * step;
      this.z += (dz / distance) * step;
      this.#turn(Math.atan2(dx, dz), dt);
      return;
    }
    this.x = x;
    this.z = z;
    const last = this.#direction > 0 ? this.path.length - 1 : 0;
    if (this.#next === last) {
      this.#wait = last === 0 ? REST : PAUSE;
      this.#direction *= -1;
    }
    this.#next += this.#direction;
  }

  /** Le point visé, décalé à droite du sens de la marche. */
  #lanePoint() {
    const [x, z] = this.path[this.#next];
    const [fromX, fromZ] = this.path[this.#next - this.#direction];
    const length = Math.hypot(x - fromX, z - fromZ);
    return [x - ((z - fromZ) / length) * LANE, z + ((x - fromX) / length) * LANE];
  }

  #headingTo([x, z]) {
    return Math.atan2(x - this.x, z - this.z);
  }

  #turn(goal, dt) {
    const gap = Math.atan2(Math.sin(goal - this.heading), Math.cos(goal - this.heading));
    this.heading += gap * Math.min(1, dt * TURN);
  }
}
