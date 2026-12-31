import { STAIN_PAY } from '../../balance.js';
import { STAIN_TYPES } from '../../stains.js';
import { missingUpgrades, upgradeLabel } from '../../upgrades/toughStains.js';

/** Nettoyer des taches. Éléments : voir placement.js. */
export const stains = {
  todo: (count) => `${count} taches`,
  done: (count) => `${count} taches nettoyées`,
  sound: { url: new URL('../../sounds/stain.mp3', import.meta.url), level: 0.5 },
  pay: ({ type }) => STAIN_PAY[type],
  /** Sans ces upgrades, les taches tenaces du contrat ne partiront pas. */
  notice(elements, progress) {
    const needs = elements.map(({ type, level }) => ({ tool: STAIN_TYPES[type].tool, level }));
    const missing = missingUpgrades(needs, (id) => progress.upgradeLevel(id));
    return missing.length ? `Taches tenaces. À acheter au magasin : ${missing.map(upgradeLabel).join(', ')}` : '';
  },
};
