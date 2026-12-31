import { UPGRADES } from './catalogue.js';

/**
 * Ce qui empêche `tool` de nettoyer cette tache, ou null. Une tache normale part avec n'importe quel outil.
 * Une tache tenace (`stain.level`) ne part qu'avec le sien, amélioré au moins à ce niveau :
 * { upgrade, level } s'il faut l'acheter, { upgrade } s'il suffit de le prendre en main.
 */
export function obstacle({ type, level }, tool, equipment) {
  if (!level) return null;
  const upgrade = UPGRADES.find((entry) => entry.tool === type.tool);
  if (equipment.toolLevel(type.tool) < level) return { upgrade, level };
  return tool.id === type.tool ? null : { upgrade };
}

/** Deux lignes : la tache, puis ce qu'il faut pour la nettoyer. */
export function obstacleText(stain, { upgrade, level }) {
  if (!level) return `${stain.name}\nNe part qu’avec : ${upgrade.name}`;
  return `${stain.name}\nAu magasin : « ${upgrade.levels[level - 1].name} » (${upgrade.name}, niveau ${level})`;
}
