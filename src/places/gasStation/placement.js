// Pour décrire les taches d'un contrat à la station : au sol ou contre un de ses murs plats.
import { onWall as wallStain, floorOn } from '../placement.js';
import { HALF_LENGTH, HALF_WIDTH, SHOP, WASH, groundHeight } from './layout.js';

/** Murs qui peuvent porter une tache. `x` ou `z` : le plan du mur. `facing` : direction vers laquelle il est tourné. */
export const WALLS = {
  shopFront: { z: SHOP.maxZ, facing: 'south' }, // Libre à droite de la vitrine, de x = 0,2 à 3.
  shopEast: { x: SHOP.maxX, facing: 'east' },
  shopWest: { x: SHOP.minX, facing: 'west' },
  washEast: { x: WASH.maxX, facing: 'east' },
  washWest: { x: WASH.minX, facing: 'west' },
  washInsideEast: { x: WASH.maxX - WASH.wall, facing: 'west' },
  washInsideWest: { x: WASH.minX + WASH.wall, facing: 'east' },
  washBack: { z: WASH.minZ + WASH.wall, facing: 'south' },
  east: { x: HALF_LENGTH, facing: 'west' },
  west: { x: -HALF_LENGTH, facing: 'east' },
  south: { z: HALF_WIDTH, facing: 'north' },
};

/** `along` : position le long du mur, en x ou en z. */
export function onWall(type, wall, along, y, size, tag) {
  const { x = along, z = along, facing } = WALLS[wall];
  return wallStain(type, facing, x, y, z, size, tag);
}

export const floor = floorOn(groundHeight);

/** Rend une tache tenace : son outil doit être amélioré à ce niveau. */
export const tough = (level, stain) => ({ ...stain, level });
