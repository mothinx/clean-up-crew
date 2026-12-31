// Où en est la vie du quartier, de 0 (sale et gris) à 1 (propre et vivant). Sans affichage.
// Chaque tâche finie ranime surtout ses alentours : une carte vue de dessus garde la valeur de chaque endroit.

export const MAP_SIZE = 32;
const REACH = 5; // Distance (m) à laquelle une tâche finie agit encore nettement.
const EVERYWHERE = 0.02; // Loin de toute tâche, l'endroit suit l'avancement général.
const SPEED = 0.9; // Vitesse du changement : environ deux secondes pour voir l'effet d'un coup de propre.

export class Life {
  #chores = [];
  #weights = []; // Pour chaque tâche, sa part dans chaque case de la carte.
  #doneCount = -1;
  #goal = new Float32Array(MAP_SIZE * MAP_SIZE);
  #shown = new Float32Array(MAP_SIZE * MAP_SIZE);
  #overallGoal = 0;
  #moving = false;

  /** `bounds` : les limites du lieu autour de (0, 0), { halfLength, halfWidth }. */
  constructor({ halfLength, halfWidth }) {
    this.halfLength = halfLength;
    this.halfWidth = halfWidth;
    this.overall = 0;
    /** La carte affichée, de 0 à 255 : une ligne par bande de Z, une colonne par bande de X. */
    this.map = new Uint8Array(MAP_SIZE * MAP_SIZE);
  }

  /** `chores` : ce qu'il y a à faire, [{ position: { x, z }, isDone() }]. */
  load(chores) {
    const totals = new Float32Array(this.map.length);
    this.#chores = chores;
    this.#weights = chores.map(({ position }) => totals.map((_, cell) => {
      const x = ((cell % MAP_SIZE + 0.5) / MAP_SIZE * 2 - 1) * this.halfLength;
      const z = ((Math.floor(cell / MAP_SIZE) + 0.5) / MAP_SIZE * 2 - 1) * this.halfWidth;
      const squared = (x - position.x) ** 2 + (z - position.z) ** 2;
      return EVERYWHERE + Math.exp(-squared / (2 * REACH ** 2));
    }));
    for (const weights of this.#weights) weights.forEach((weight, cell) => { totals[cell] += weight; });
    for (const weights of this.#weights) weights.forEach((weight, cell) => { weights[cell] = weight / totals[cell]; });
  }

  /** Affiche aussitôt l'état des tâches, sans transition. */
  reset() {
    this.#aim();
    this.#shown.set(this.#goal);
    this.overall = this.#overallGoal;
    this.#moving = false;
    this.#draw();
  }

  /** Rapproche la carte de l'état des tâches. Renvoie vrai si elle a changé. */
  update(dt) {
    let done = 0;
    for (const chore of this.#chores) if (chore.isDone()) done++;
    if (done !== this.#doneCount) this.#aim();
    if (!this.#moving) return false;

    const step = 1 - Math.exp(-dt * SPEED * 2);
    let gap = Math.abs(this.#overallGoal - this.overall);
    this.overall += (this.#overallGoal - this.overall) * step;
    for (let cell = 0; cell < this.map.length; cell++) {
      const missing = this.#goal[cell] - this.#shown[cell];
      this.#shown[cell] += missing * step;
      gap = Math.max(gap, Math.abs(missing));
    }
    if (gap < 0.002) this.reset();
    else this.#draw();
    return true;
  }

  #aim() {
    const done = this.#chores.map((chore) => chore.isDone());
    this.#doneCount = done.filter(Boolean).length;
    // Un lieu où il n'y a rien à faire est déjà vivant.
    this.#goal.fill(done.length === 0 ? 1 : 0);
    this.#overallGoal = done.length === 0 ? 1 : this.#doneCount / done.length;
    this.#weights.forEach((weights, index) => {
      if (!done[index]) return;
      for (let cell = 0; cell < weights.length; cell++) this.#goal[cell] += weights[cell];
    });
    this.#moving = true;
  }

  #draw() {
    for (let cell = 0; cell < this.map.length; cell++) this.map[cell] = Math.min(255, Math.round(this.#shown[cell] * 255));
  }
}
