import { buildPark } from './build.js';
import { BOUNDS, START, WALKS, WASTE_ZONES, buildShape, groundHeight } from './plan.js';

/** Le parc : fontaine, kiosque à musique, jeux, terrain de pétanque et maison du gardien. */
export const park = {
  id: 'parc',
  name: 'Le parc',
  start: START,
  bounds: BOUNDS,
  wasteZones: WASTE_ZONES,
  walks: WALKS,
  groundHeight,
  shape: buildShape,
  build: buildPark,
};
