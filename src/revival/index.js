import { colours } from './colours.js';
import { daylight } from './daylight.js';
import { Life } from './life.js';
import { residents } from './residents.js';

/**
 * Ce qui change quand un lieu revit. Un effet est une fonction qui reçoit le lieu (places/worlds.js) et sa `life`
 * (life.js), et renvoie update({ dt, changed, player }) et, au besoin, reset().
 * `changed` : la vie du lieu a bougé. `player` : position du joueur.
 */
const EFFECTS = [
  colours,
  daylight,
  residents,
];

/**
 * Un lieu qui reprend vie à mesure qu'on le nettoie. À créer quand son décor est dans la scène,
 * mais avant les taches et les détritus, qui gardent leurs couleurs.
 */
export class Revival {
  constructor(world) {
    this.life = new Life(world.place.bounds);
    this.effects = EFFECTS.map((create) => create({ ...world, life: this.life }));
  }

  reset(player) {
    this.life.reset();
    for (const effect of this.effects) {
      effect.reset?.();
      effect.update({ dt: 0, changed: true, player });
    }
  }

  update(dt, player) {
    const changed = this.life.update(dt);
    for (const effect of this.effects) effect.update({ dt, changed, player });
  }
}

/** Fonctionnalité du jeu qui fait revivre le lieu où l'on travaille. Vient après celles qui posent les choses à nettoyer. */
export class Reviving {
  #systems;

  /** `systems()` : les fonctionnalités dont les `chores` comptent, voir `Life.load`. */
  constructor(camera, systems) {
    this.camera = camera;
    this.#systems = systems;
  }

  enter({ revival }) {
    this.revival = revival;
  }

  reset() {
    this.revival.life.load(this.#systems().flatMap(({ chores = [] }) => chores));
    this.revival.reset(this.camera.position);
  }

  update() {}

  /** Tourne aussi après la fin du contrat, pour voir le dernier endroit s'animer. */
  animate(dt) {
    this.revival.update(dt, this.camera.position);
  }
}
