import { HALF_LENGTH, HALF_WIDTH, groundHeight } from './layout.js';
import { buildStation, createGasStation } from './scene.js';

/** La station-service : boutique, pompes sous un auvent et lavage auto. */
export const gasStation = {
  id: 'station',
  name: 'La station-service',
  start: { x: -11, z: 10.5, yaw: -0.7 },
  bounds: { halfLength: HALF_LENGTH, halfWidth: HALF_WIDTH },
  wasteZones: [
    { x: -20, z: 1, angle: Math.PI / 2 },
    { x: 6, z: -15, angle: 0 },
    { x: 20, z: 2.5, angle: -Math.PI / 2 },
  ],
  // Promenades des habitants. Le premier point est caché : derrière le lavage, puis derrière la boutique.
  walks: [
    [[17.3, -13.5], [17.3, -1], [6, -1], [6, 5]],
    [[-14.1, -13], [-14.1, -7], [-5, -7.4], [4.5, -7]],
  ],
  groundHeight,
  shape: buildStation,
  build: createGasStation,
};
