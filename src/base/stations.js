import * as THREE from 'three';
import { inShop } from './plan.js';

/** Portée du regard dans la base, en mètres. */
const REACH = 3.4;

const ray = new THREE.Ray();
const point = new THREE.Vector3();

/**
 * Ce que le joueur regarde, ou null. `stations` : [{ box, indoor }], où `box` est un volume simple
 * et `indoor` dit s'il est dans le magasin : on ne vise rien à travers la vitrine.
 */
export function aimAt(camera, stations) {
  ray.origin.copy(camera.position);
  camera.getWorldDirection(ray.direction);
  const indoor = inShop(camera.position);
  let best = null;
  let nearest = REACH;
  for (const station of stations) {
    if (station.indoor !== indoor || !ray.intersectBox(station.box, point)) continue;
    const distance = point.distanceTo(ray.origin);
    if (distance < nearest) {
      nearest = distance;
      best = station;
    }
  }
  return best;
}
