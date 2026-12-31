const JUMP_HEIGHT = 0.9;
const GRAVITY = 18;
const TAKEOFF_SPEED = Math.sqrt(2 * GRAVITY * JUMP_HEIGHT);
// Un appui juste avant de toucher le sol compte encore, sinon le saut paraît ignoré.
const BUFFER_SECONDS = 0.12;

/** Saut du joueur : une hauteur au-dessus du sol, à ajouter à celle des yeux. */
export class Jump {
  constructor() {
    this.reset();
  }

  reset() {
    this.height = 0;
    this.velocity = 0;
    this.grounded = true;
    this.buffer = 0;
  }

  /** Demande un saut. Il part à la prochaine image si le joueur est au sol. */
  press() {
    this.buffer = BUFFER_SECONDS;
  }

  update(dt) {
    if (this.grounded && this.buffer > 0) {
      this.grounded = false;
      this.velocity = TAKEOFF_SPEED;
      this.buffer = 0;
    }
    this.buffer = Math.max(0, this.buffer - dt);
    if (this.grounded) return;

    // Formule exacte de la chute : le saut a la même hauteur à 30 et à 120 images par seconde.
    this.height += this.velocity * dt - (GRAVITY * dt * dt) / 2;
    this.velocity -= GRAVITY * dt;
    if (this.height <= 0 && this.velocity < 0) {
      this.height = 0;
      this.velocity = 0;
      this.grounded = true;
    }
  }
}
