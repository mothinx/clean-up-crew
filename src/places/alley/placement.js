// Pour décrire les taches d'un contrat de la ruelle.
import { floorOn, onWall } from '../placement.js';
import { FACADES, groundHeight } from './plan.js';

export const floor = floorOn(groundHeight);

/** Contre une façade de plan.js. `at` : position le long du mur, en x ou en z comme ses fenêtres. */
export function onFacade(type, name, at, y, size, tag) {
  const { facing, line } = FACADES[name];
  const [x, z] = facing === 'south' || facing === 'north' ? [at, line] : [line, at];
  return onWall(type, facing, x, y, z, size, tag);
}
