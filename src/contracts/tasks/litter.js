import { LITTER_PAY } from '../../balance.js';

/** Ramasser des détritus. Éléments : [type, x, z], hors des maisons et des obstacles. */
export const litter = {
  todo: (count) => `${count} détritus`,
  done: (count) => `${count} détritus jetés`,
  pay: ([type]) => LITTER_PAY[type],
};
