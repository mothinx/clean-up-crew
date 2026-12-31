import { alley } from './alley.js';
import { easy } from './easy.js';
import { gasStation } from './gasStation.js';
import { hard } from './hard.js';
import { medium } from './medium.js';
import { park } from './park.js';

/**
 * Contrats, dans l'ordre où le joueur les voit. Aucun affichage ici : le tableau du van les propose (base/contractDoor.js).
 * id : écrit dans la sauvegarde du joueur, à ne jamais changer. bonus : prime de fin, en euros.
 * place : id du lieu, voir ../places/index.js. Sans ce champ, le contrat se passe dans le quartier.
 * requires : conditions pour l'ouvrir, voir requirements.js. Vide : ouvert dès le début.
 * tasks : le travail demandé, { sorte: éléments }. Sortes possibles : tasks/index.js. Une seule peut suffire.
 * hidingSpots, au besoin : [x, z], cachettes possibles de l'objet rare (../finds/), hors des obstacles.
 */
export const CONTRACTS = [
  easy,
  medium,
  alley,
  park,
  gasStation,
  hard,
];

export const findContract = (id) => CONTRACTS.find((contract) => contract.id === id);

/** Ce qu'il reste à faire pour ouvrir un contrat, en phrases. Vide s'il est ouvert. */
export const missingRequirements = (contract, progress) =>
  contract.requires.filter(({ met }) => !met(progress)).map(({ text }) => text(CONTRACTS));

export const isUnlocked = (contract, progress) => contract.requires.every(({ met }) => met(progress));
