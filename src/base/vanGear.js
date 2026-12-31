import * as THREE from 'three';
import { UPGRADES } from '../upgrades/catalogue.js';
import { levelOf } from '../upgrades/equipment.js';
import { label, printed } from './kit.js';
import { VAN_LABEL, VanLabels } from './signs.js';
import { FLOOR, GEAR_START, PARTITION } from './van.js';

// Rangement du van, vu par la porte latérale : une place par upgrade, avec le modèle possédé.
const END = 1.6; // Bout du rangement côté arrière, dans le repère du van
const SPAN = END - GEAR_START; // La paroi de la cabine cacherait ce qui dépasse.

export class VanGear {
  /** `van` : le groupe du van, dans lequel le matériel est rangé. */
  constructor(van, products, progress) {
    this.progress = progress;
    this.labels = new VanLabels(UPGRADES.length);
    const material = printed(this.labels.texture);
    const step = SPAN / UPGRADES.length;
    const scale = Math.min(0.76, step * 1.52);
    this.slots = UPGRADES.map((upgrade, i) => {
      // De gauche à droite pour le joueur, qui regarde vers +Z.
      const x = END - (i + 0.5) * step;
      const width = Math.min(0.48, step - 0.02);
      const tag = new THREE.Mesh(label(width, width * 0.21, { x: 0, y: i * VAN_LABEL.height, width: 512, height: 104 }, this.labels.image), material);
      tag.position.set(x, 1.9, PARTITION - 0.04);
      tag.rotation.y = Math.PI;
      van.add(tag);
      // Un modèle par niveau, 0 compris : seul le niveau possédé est visible.
      const models = Array.from({ length: upgrade.levels.length + 1 }, (_, level) => {
        const model = products.create(upgrade.id, level);
        model.scale.multiplyScalar(scale);
        model.position.set(x, FLOOR, PARTITION - 0.3);
        model.rotation.y = Math.PI;
        van.add(model);
        return model;
      });
      return { upgrade, models };
    });
  }

  refresh() {
    const levels = this.slots.map(({ upgrade }) => levelOf((id) => this.progress.upgradeLevel(id), upgrade));
    this.slots.forEach(({ models }, i) => models.forEach((model, level) => { model.visible = level === levels[i]; }));
    this.labels.draw(this.slots.map(({ upgrade: { name, levels: { length } } }, i) => ({ name, level: levels[i], max: length })));
  }
}
