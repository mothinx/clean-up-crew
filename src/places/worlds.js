import * as THREE from 'three';
import { Revival } from '../revival/index.js';
import { createSkyline } from '../skyline.js';
import { createDaylight } from '../street.js';
import { PLACES, placeOf } from './index.js';

/** Les décors des lieux, chacun dans sa scène : seul celui où l'on est coûte au rendu. */
export class Worlds {
  #anisotropy;
  #built = new Map();

  constructor(anisotropy) {
    this.#anisotropy = anisotropy;
    /** Le quartier, construit tout de suite : les autres lieux réutilisent son ciel et ses matières. */
    this.city = this.#build(PLACES[0]);
  }

  /** Décor d'un contrat, construit à la première visite : { place, scene, meshes, colliders, start, ... }. */
  of(contract) {
    const place = placeOf(contract);
    return this.#built.get(place) ?? this.#build(place);
  }

  #build(place) {
    const scene = new THREE.Scene();
    createDaylight(scene, this.city?.scene);
    if (this.city) {
      const horizon = new THREE.Mesh(this.skyline.geometry, this.skyline.material);
      horizon.renderOrder = this.skyline.renderOrder;
      scene.add(horizon);
    } else {
      this.skyline = createSkyline(scene, this.#anisotropy);
    }
    const { start, wasteZones, groundHeight } = place;
    const built = place.build(scene, { anisotropy: this.#anisotropy, materials: this.city?.materials });
    const world = { place, scene, start, wasteZones, groundHeight, ...built };
    world.revival = new Revival(world);
    this.#built.set(place, world);
    return world;
  }
}
