import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit } from '../kit.js';

/** Carton : ce qu'on voit d'un upgrade qui n'a pas encore son modèle. */
function build(materials) {
  return new Kit()
    .add('matte', new RoundedBoxGeometry(0.42, 0.36, 0.34, 2, 0.008), { at: [0, 0.18, 0], color: 0xb58a5a })
    .add('matte', new THREE.BoxGeometry(0.06, 0.364, 0.344), { at: [0, 0.18, 0], color: 0xd9c9a3 })
    .build(materials);
}

export const carton = { build, widen: 0.12, grow: 0.12 };
