import { UPGRADES } from './catalogue.js';
import { levelOf } from './equipment.js';

/** Premier niveau d'upgrade qui donne à cet outil la puissance `power` : { upgrade, level }, ou null. */
export function upgradeFor(toolId, power, upgrades = UPGRADES) {
  for (const upgrade of upgrades) {
    if (upgrade.tool !== toolId) continue;
    const index = upgrade.levels.findIndex(({ effect }) => effect.power >= power);
    if (index >= 0) return { upgrade, level: index + 1 };
  }
  return null;
}

/**
 * Ce qui empêche `tool` de nettoyer cette tache, ou null. Une tache normale part avec n'importe quel outil.
 * Une tache tenace (`stain.level`) ne part qu'avec le sien, assez puissant :
 * { missing } dit quoi acheter, { use } quel outil prendre en main.
 */
export function obstacle({ type, level }, tool, equipment) {
  if (!level) return null;
  const right = equipment.tool(type.tool);
  if (right.power < level) return { missing: upgradeFor(type.tool, level) };
  return tool.id === type.tool ? null : { use: right };
}

/** « Buse large » (Haute pression, niveau 1) */
export const upgradeLabel = ({ upgrade, level }) => `« ${upgrade.levels[level - 1].name} » (${upgrade.name}, niveau ${level})`;

/** Deux lignes : la tache, puis ce qu'il faut pour la nettoyer. */
export function obstacleText(stain, { missing, use }) {
  return `${stain.name}\n${use ? `Ne part qu’avec : ${use.short}` : `Au magasin : ${upgradeLabel(missing)}`}`;
}

/**
 * Upgrades qui manquent pour nettoyer ces taches, à annoncer avant d'accepter un contrat :
 * [{ upgrade, level }]. `needs` : [{ tool, level }], l'outil et le niveau exigés par chaque tache.
 */
export function missingUpgrades(needs, getLevel) {
  const missing = new Map();
  for (const { tool, level: power = 0 } of needs) {
    const needed = power > 0 ? upgradeFor(tool, power) : null;
    if (!needed || levelOf(getLevel, needed.upgrade) >= needed.level) continue;
    missing.set(needed.upgrade, Math.max(needed.level, missing.get(needed.upgrade) ?? 0));
  }
  return [...missing].map(([upgrade, level]) => ({ upgrade, level }));
}
