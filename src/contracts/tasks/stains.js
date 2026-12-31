import { STAIN_PAY } from '../../balance.js';

/** Nettoyer des taches. Éléments : voir placement.js. */
export const stains = {
  todo: (count) => `${count} taches`,
  done: (count) => `${count} taches nettoyées`,
  pay: ({ type }) => STAIN_PAY[type],
};
