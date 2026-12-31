import { UPGRADES } from './catalogue.js';

const byTool = (id) => UPGRADES.find(({ tool }) => tool === id);

/** Niveau possédé d'un upgrade, jamais au-delà du dernier. 0 : rien d'acheté. `getLevel(id)` lit la progression. */
export function levelOf(getLevel, { id, levels: steps }) {
  const level = Math.floor(getLevel(id));
  return level > 0 ? Math.min(level, steps.length) : 0;
}

/** L'outil tel qu'il est à ce niveau : mêmes champs, réglages multipliés. `width` agrandit aussi le modèle en main. */
function improve(tool, { rate = 1, radius = 1, reach = 1 } = {}) {
  return {
    ...tool,
    rate: tool.rate * rate,
    slowRate: tool.slowRate * rate,
    radius: tool.radius * radius,
    reach: tool.reach * reach,
    width: radius,
    particles: Object.fromEntries(Object.entries(tool.particles).map(([kind, count]) => [kind, count * Math.sqrt(rate)])),
  };
}

/**
 * Upgrades qui manquent pour nettoyer ces taches, à annoncer avant d'accepter un contrat :
 * [{ upgrade, level }]. `needs` : [{ tool, level }], l'outil et le niveau exigés par chaque tache.
 */
export function missingUpgrades(needs, getLevel) {
  const missing = new Map();
  for (const { tool, level = 0 } of needs) {
    const upgrade = byTool(tool);
    if (!upgrade || levelOf(getLevel, upgrade) >= level) continue;
    missing.set(upgrade, Math.max(level, missing.get(upgrade) ?? 0));
  }
  return [...missing].map(([upgrade, level]) => ({ upgrade, level }));
}

/**
 * Matériel du joueur, avec l'effet de ses upgrades. `getLevel(id)` est relu à chaque appel :
 * un achat prend effet tout de suite.
 */
export class Equipment {
  #tools = new Map();

  constructor(tools, getLevel = () => 0) {
    this.getLevel = getLevel;
    // Calculé une fois : rien à recréer à chaque frame.
    for (const tool of tools) {
      const steps = byTool(tool.id)?.levels ?? [];
      this.#tools.set(tool.id, [improve(tool), ...steps.map(({ effect }) => improve(tool, effect))]);
    }
  }

  toolLevel(id) {
    const upgrade = byTool(id);
    return upgrade ? levelOf(this.getLevel, upgrade) : 0;
  }

  /** Les réglages d'un outil au niveau possédé. */
  tool(id) {
    return this.#tools.get(id)[this.toolLevel(id)];
  }

  /** Nombre de détritus que porte le sac, ou `base` sans upgrade. */
  bagSize(base) {
    const bag = UPGRADES.find(({ id }) => id === 'bag');
    return bag.levels[levelOf(this.getLevel, bag) - 1]?.effect.capacity ?? base;
  }
}
