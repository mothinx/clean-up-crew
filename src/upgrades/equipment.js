import { UPGRADES } from './catalogue.js';
import { EFFECTS } from './effects.js';

/** Niveau possédé d'un upgrade, jamais au-delà du dernier. 0 : rien d'acheté. `getLevel(id)` lit la progression. */
export function levelOf(getLevel, { id, levels }) {
  const level = Math.floor(getLevel(id));
  return level > 0 ? Math.min(level, levels.length) : 0;
}

/**
 * Matériel du joueur, avec l'effet de tous ses upgrades. Le jeu lui demande ses réglages, sans connaître
 * les upgrades. `getLevel(id)` est relu à chaque appel : un achat prend effet tout de suite.
 */
export class Equipment {
  #tools;
  #upgrades;
  #getLevel;
  #cache = new Map();

  constructor(tools, getLevel = () => 0, upgrades = UPGRADES) {
    this.#tools = new Map(tools.map((tool) => [tool.id, tool]));
    this.#getLevel = getLevel;
    this.#upgrades = upgrades;
  }

  /** Une valeur du joueur (`bagSize`…) à partir de sa valeur de départ. */
  stat(name, base) {
    return this.#apply(name, base, null);
  }

  /** Un outil avec ses upgrades : mêmes champs que dans tools/, plus `power` et `width`, qui élargit le modèle. */
  tool(id) {
    // Appelé à chaque frame : recalculé seulement après un achat.
    const key = this.#upgrades.map((upgrade) => (upgrade.tool === id ? levelOf(this.#getLevel, upgrade) : '')).join();
    const cached = this.#cache.get(id);
    if (cached?.key === key) return cached.tool;
    const tool = this.#improve(this.#tools.get(id));
    this.#cache.set(id, { key, tool });
    return tool;
  }

  #apply(name, base, toolId) {
    let value = base;
    for (const upgrade of this.#upgrades) {
      if (upgrade.tool !== toolId) continue;
      const bonus = upgrade.levels[levelOf(this.#getLevel, upgrade) - 1]?.effect[name];
      if (bonus !== undefined) value = EFFECTS[name].apply(value, bonus);
    }
    return value;
  }

  #improve(tool) {
    const better = { ...tool, power: 0 };
    for (const name of Object.keys(EFFECTS)) {
      if (name in better) better[name] = this.#apply(name, better[name], tool.id);
    }
    const speed = better.rate / tool.rate;
    better.slowRate = tool.slowRate * speed;
    better.width = better.radius / tool.radius;
    better.particles = Object.fromEntries(Object.entries(tool.particles).map(([kind, count]) => [kind, count * Math.sqrt(speed)]));
    return better;
  }
}
