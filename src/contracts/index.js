import { easy } from './easy.js';
import { hard } from './hard.js';
import { medium } from './medium.js';

/**
 * Contrats, du plus simple au plus difficile. Aucun affichage ici : l'écran qui les propose est à part (menu.js).
 * id : écrit dans la sauvegarde du joueur, à ne jamais changer. bonus : prime de fin, en euros.
 * after : id du contrat à terminer pour ouvrir celui-ci, ou null.
 * stains : voir placement.js. litter : [type, x, z], hors des maisons et des obstacles.
 * hidingSpots, au besoin : [x, z], cachettes possibles de l'objet rare (../finds/).
 */
export const CONTRACTS = [
  easy,
  medium,
  hard,
];

export const findContract = (id) => CONTRACTS.find((contract) => contract.id === id);

/** Contrat à terminer avant celui-ci, ou null s'il est ouvert. */
export function missingContract(contract, progress) {
  if (!contract.after || progress.timesCompleted(contract.after) > 0) return null;
  return findContract(contract.after);
}

export const isUnlocked = (contract, progress) => missingContract(contract, progress) === null;
