// Pour décrire les taches d'un contrat de la ruelle.
import { FACADES, FACING, groundHeight } from './plan.js';

export const floor = (type, x, z, size) => ({ type, size, position: [x, groundHeight(x, z), z], floor: true });

/** Contre une façade de plan.js. `at` : position le long du mur, en x ou en z comme ses fenêtres. */
export function onFacade(type, name, at, y, size, tag) {
  const { facing, line } = FACADES[name];
  const position = facing === 'south' || facing === 'north' ? [at, y, line] : [line, y, at];
  return { type, size, position, angle: FACING[facing].angle, tag };
}
