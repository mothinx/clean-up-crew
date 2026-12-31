import { easy } from './easy.js';
import { gasStation } from './gasStation.js';
import { hard } from './hard.js';
import { medium } from './medium.js';

/**
 * Contrats, du plus simple au plus difficile. Aucun affichage ici : le tableau qui les propose est dans le van (base/contractDoor.js).
 * id : écrit dans la sauvegarde du joueur, à ne jamais changer. bonus : prime de fin, en euros.
 * after : id du contrat à terminer pour ouvrir celui-ci, ou null.
 * place : id du lieu, voir ../places/index.js. Sans ce champ, le contrat se passe dans le quartier.
 * stains : voir placement.js. litter : [type, x, z], hors des maisons et des obstacles.
 */
export const CONTRACTS = [
  easy,
  medium,
  gasStation,
  hard,
];

export const findContract = (id) => CONTRACTS.find((contract) => contract.id === id);

/** Contrat à terminer avant celui-ci, ou null s'il est ouvert. */
export function missingContract(contract, progress) {
  if (!contract.after || progress.timesCompleted(contract.after) > 0) return null;
  return findContract(contract.after);
}

export const isUnlocked = (contract, progress) => missingContract(contract, progress) === null;
