const DROP = 0.75; // Abaissement des yeux, en mètres
const DURATION = 0.2; // Durée du passage debout-accroupi, en secondes

/** Accroupissement : C pour se baisser, C à nouveau pour se relever. */
export class Crouch {
  #progress = 0; // 0 = debout, 1 = accroupi

  constructor() {
    this.active = false;
  }

  toggle() {
    this.active = !this.active;
  }

  reset() {
    this.active = false;
    this.#progress = 0;
  }

  update(dt) {
    const step = dt / DURATION;
    this.#progress = this.active ? Math.min(1, this.#progress + step) : Math.max(0, this.#progress - step);
  }

  /** Distance à retirer à la hauteur des yeux, indépendante de tout autre décalage vertical. */
  get drop() {
    const t = this.#progress;
    return DROP * t * t * (3 - 2 * t);
  }
}
