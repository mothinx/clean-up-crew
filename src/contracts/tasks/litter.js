import { LITTER_PAY } from '../../balance.js';

/** Ramasser des détritus. Éléments : [type, x, z], hors des maisons et des obstacles. */
export const litter = {
  todo: (count) => `${count} détritus`,
  done: (count) => `${count} détritus jetés`,
  sound: { url: new URL('../../sounds/litter.mp3', import.meta.url), level: 0.4 },
  pay: ([type]) => LITTER_PAY[type],
};
