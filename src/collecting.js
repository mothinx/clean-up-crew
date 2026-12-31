import { FINDER_FROM, nearest } from './finder.js';
import { BAG_SIZE, Litter } from './litter.js';
import { createLitterMaterial } from './litterModels.js';

/** Ramasser les détritus et les jeter : relie les objets (litter.js) au joueur et à l'affichage. */
export class Collecting {
  task = 'litter'; // Voir contracts/tasks/index.js.

  /** `refreshShadows` : à appeler quand un détritus disparaît ou revient. `onDone(éléments)` : ils viennent d'être jetés. */
  constructor({ camera, hud, anisotropy, equipment, refreshShadows, onDone }) {
    this.camera = camera;
    this.hud = hud;
    this.refreshShadows = refreshShadows;
    this.onDone = onDone;
    this.litter = new Litter(createLitterMaterial(anisotropy), () => equipment.stat('bagSize', BAG_SIZE));
  }

  /** Change de lieu, voir places/worlds.js. */
  enter(world) {
    this.litter.enter(world);
  }

  get done() {
    return this.litter.left === 0;
  }

  /** Ce qu'il y a à jeter, pour faire revivre les alentours (voir revival/life.js). */
  get chores() {
    return this.litter.items.map((item) => ({ position: item.ground, isDone: () => item.state === 'thrown' }));
  }

  interact() {
    const carried = this.litter.bag.map(({ definition }) => definition);
    if (this.litter.interact(this.camera) === 'throw') this.onDone(carried);
  }

  /** Remplace les détritus par ceux d'un contrat. */
  load(definitions) {
    this.litter.load(definitions);
  }

  reset() {
    this.litter.reset();
    this.refreshShadows();
  }

  update() {
    const { litter, camera, hud } = this;
    hud.setLitter(litter, this.#finder());
    hud.setAction(litter.aim(camera), litter.bag.length);
  }

  animate(dt) {
    if (this.litter.update(dt)) this.refreshShadows();
  }

  /** Guide vers les derniers détritus, ou vers une zone de déchets quand il faut vider le sac. */
  #finder() {
    const { bag, bagSize, onGround, bins } = this.litter;
    const to = (label, items) => ({ label, ...nearest(this.camera, items.map(({ position }) => position)) });
    const canPick = onGround.length > 0 && bag.length < bagSize;
    if (canPick && onGround.length <= FINDER_FROM) return to('Détritus', onGround);
    return bag.length > 0 ? to('Zone de déchets', bins) : null;
  }
}
