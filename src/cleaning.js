import * as THREE from 'three';
import { Effects } from './effects.js';
import { FINDER_FROM, nearest } from './finder.js';
import { createStains } from './stains.js';
import { TOOLS } from './tools/index.js';
import { ToolView } from './tools/view.js';
import { obstacle } from './upgrades/toughStains.js';

const CENTER = new THREE.Vector2();

/** Nettoyer les taches : outil en main, visée, effets et affichage de la progression. */
export class Cleaning {
  task = 'stains'; // Voir contracts/tasks/index.js.
  #raycaster = new THREE.Raycaster();
  #hit = { point: new THREE.Vector3(), normal: new THREE.Vector3() };
  #nozzle = new THREE.Vector3();
  #toolIndex = 0;

  /** `onDone(éléments)` : appelée quand une tache vient d'être finie, avec sa description dans le contrat. */
  constructor({ camera, hud, player, equipment, sounds, onDone }) {
    this.camera = camera;
    this.hud = hud;
    this.player = player;
    this.equipment = equipment;
    this.sounds = sounds;
    this.onDone = onDone;
    this.stains = [];
    this.toolView = new ToolView(camera.aspect);
    this.effects = new Effects();
  }

  /** Change de lieu, voir places/worlds.js. */
  enter(world) {
    this.world = world;
    this.effects.enter(world);
  }

  get done() {
    return this.stains.every(({ clean }) => clean);
  }

  /** Ce qu'il y a à nettoyer, pour faire revivre les alentours (voir revival/life.js). */
  get chores() {
    return this.stains.map((stain) => ({ position: stain.mesh.position, isDone: () => stain.clean }));
  }

  selectTool(index) {
    if (index !== this.#toolIndex) this.toolView.select(index);
    this.#toolIndex = index;
    this.effects.stop();
    this.hud.setTool(index);
  }

  cycleTool(step) {
    this.selectTool((this.#toolIndex + step + TOOLS.length) % TOOLS.length);
  }

  /** Remplace les taches par celles d'un contrat. */
  load(definitions) {
    const previous = this.stains;
    this.stains = createStains(this.world.scene, definitions);
    for (const stain of previous) stain.dispose();
  }

  reset() {
    for (const stain of this.stains) stain.reset();
    this.selectTool(0);
  }

  stop() {
    this.effects.stop();
  }

  update(dt, input) {
    const { camera, stains, toolView, effects, hud, equipment } = this;
    const tool = equipment.tool(TOOLS[this.#toolIndex].id);
    const target = this.#aim(tool.reach);

    if (input.using) {
      effects.use(dt, tool, camera, target, toolView.nozzlePosition(camera, this.#nozzle));
      if (target) {
        for (const stain of stains) {
          if (stain.clean || obstacle(stain, tool, equipment)) continue;
          const rate = stain.type.tool === tool.id ? tool.rate : tool.slowRate;
          stain.scrub(target.point, tool.radius, rate * dt);
          if (stain.clean) this.onDone([stain.definition]);
        }
      }
    } else {
      effects.stop();
    }
    this.sounds.setAction(input.using && (target || tool.sound.inAir) ? tool.sound : null);
    toolView.update(dt, { tool, using: input.using, moving: this.player.walking, camera, target });

    const dirty = stains.filter((stain) => !stain.clean);
    const aimed = target && stains.find((stain) => stain.contains(target.point));
    hud.setProgress(dirty.length, stains.length);
    const blocked = aimed ? obstacle(aimed, tool, equipment) : null;
    hud.setHint(aimed, tool, blocked);
    hud.setStainProgress(blocked ? null : aimed);
    const lost = dirty.length > 0 && dirty.length <= FINDER_FROM;
    hud.setFinder(lost ? nearest(camera, dirty.map(({ mesh }) => mesh.position)) : null);
  }

  animate(dt) {
    for (const stain of this.stains) stain.update(dt);
    this.effects.update(dt);
  }

  #aim(reach) {
    const hit = this.#hit;
    this.camera.updateMatrixWorld();
    this.#raycaster.setFromCamera(CENTER, this.camera);
    this.#raycaster.far = reach;
    const [first] = this.#raycaster.intersectObjects(this.world.meshes, false);
    if (!first) return null;
    hit.point.copy(first.point);
    hit.normal.copy(first.face.normal);
    return hit;
  }
}
