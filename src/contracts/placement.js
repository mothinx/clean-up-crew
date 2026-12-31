// Pour décrire les taches d'un contrat dans le quartier : posées au sol ou contre un de ses murs.
import { floorOn, onWall } from '../places/placement.js';
import { HALF_LENGTH, HALF_WIDTH, HOUSE, groundHeight } from '../world.js';

export { tag, tough } from '../places/placement.js';

const FRONT = HOUSE.z - HOUSE.depth / 2;
const SIDE = HOUSE.width / 2;

export const floor = floorOn((x, z) => groundHeight(z));

/** Façade d'une maison, côté rue. `row` : 'north' (z négatif) ou 'south' (z positif), la rangée de la maison. */
export const onFront = (type, row, x, y, size, tag) =>
  (row === 'north' ? onWall(type, 'south', x, y, -FRONT, size, tag) : onWall(type, 'north', x, y, FRONT, size, tag));

/** Côté d'une maison centrée en `houseX`. `side` : 'west' ou 'east'. */
export const onSide = (type, houseX, side, y, z, size, tag) =>
  onWall(type, side, houseX + (side === 'east' ? SIDE : -SIDE), y, z, size, tag);

/** Mur qui ferme le quartier. `along` : position le long de ce mur. */
export const onOuterWall = (type, wall, along, y, size, tag) => ({
  west: () => onWall(type, 'east', -HALF_LENGTH, y, along, size, tag),
  east: () => onWall(type, 'west', HALF_LENGTH, y, along, size, tag),
  north: () => onWall(type, 'south', along, y, -HALF_WIDTH, size, tag),
  south: () => onWall(type, 'north', along, y, HALF_WIDTH, size, tag),
})[wall]();
