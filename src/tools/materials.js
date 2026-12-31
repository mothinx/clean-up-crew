import * as THREE from 'three';
import { createToolTexture } from './textures.js';

/** Matières communes à tous les outils : une seule texture et un seul shader par matière. */
export function createToolMaterials() {
  const make = (texture, options) => {
    const map = createToolTexture(texture);
    return new THREE.MeshStandardMaterial({ map, bumpMap: map, vertexColors: true, ...options });
  };
  return {
    plastic: make('plastic', { roughness: 0.42, bumpScale: 0.4 }),
    rubber: make('plastic', { roughness: 0.8, bumpScale: 0.8 }),
    metal: make('metal', { roughness: 0.3, metalness: 0.9, bumpScale: 0.2 }),
    wood: make('wood', { roughness: 0.5, bumpScale: 0.6 }),
    bristles: make('fiber', { roughness: 0.85, bumpScale: 0.5 }),
    cotton: make('fiber', { roughness: 0.7, bumpScale: 2 }),
  };
}
