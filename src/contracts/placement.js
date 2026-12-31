// Pour décrire les taches d'un contrat : posées au sol ou contre un mur du quartier.
import { HALF_LENGTH, HALF_WIDTH, HOUSE, groundHeight } from '../world.js';

// Direction vers laquelle un mur est tourné.
const FACING = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };
const FRONT = HOUSE.z - HOUSE.depth / 2;
const SIDE = HOUSE.width / 2;

const onWall = (type, facing, x, y, z, size, tag) => ({ type, size, position: [x, y, z], angle: FACING[facing], tag });

export const floor = (type, x, z, size) => ({ type, size, position: [x, groundHeight(z), z], floor: true });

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

/** Mot d'un graffiti et couleur de sa peinture. Lettres possibles : `LETTERS` dans stainTypes/graffiti.js. */
export const tag = (text, ...paint) => ({ text, paint });

/** Rend une tache tenace : son outil doit être amélioré à ce niveau (voir upgrades/toughStains.js). */
export const tough = (level, stain) => ({ ...stain, level });
