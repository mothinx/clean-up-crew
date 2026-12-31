import { easy } from './easy.js';
import { hard } from './hard.js';
import { bakery } from './bakery.js';
import { filming } from './filming.js';
import { medium } from './medium.js';
import { retiree } from './retiree.js';

/**
 * Contrats, du plus simple au plus difficile. Aucun affichage ici : l'écran qui les propose est à part (menu.js).
 * id : écrit dans la sauvegarde du joueur, à ne jamais changer. bonus : prime de fin, en euros.
 * after : id du contrat à terminer pour ouvrir celui-ci, ou null.
 * thanks : affiché avec la paie. visits (facultatif) : ce que dit le client les fois suivantes, voir visits.js.
 * wishes (facultatif) : ses petites demandes, payées en pourboires, voir ../tips/index.js.
 * stains : voir placement.js. litter : [type, x, z], hors des maisons et des obstacles.
 */
export const CONTRACTS = [
  easy,
  bakery,
  retiree,
  medium,
  filming,
  hard,
];

export const findContract = (id) => CONTRACTS.find((contract) => contract.id === id);

/** Contrat à terminer avant celui-ci, ou null s'il est ouvert. */
export function missingContract(contract, progress) {
  if (!contract.after || progress.timesCompleted(contract.after) > 0) return null;
  return findContract(contract.after);
}

export const isUnlocked = (contract, progress) => missingContract(contract, progress) === null;
