import * as THREE from 'three';
import { createInteriors, createSurface } from '../../houseTextures.js';
import { createSurfaceMaps } from '../../streetTextures.js';

export const RESTAURANT = 'CHEZ LULU';

function createSign(anisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 216;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#23443f';
  ctx.fillRect(0, 0, 1024, 216);
  ctx.strokeStyle = '#d9b46a';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, 992, 184);
  ctx.fillStyle = '#f0dfb8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 116px Georgia, serif';
  ctx.fillText(RESTAURANT, 512, 92, 920);
  ctx.font = '400 38px Georgia, serif';
  ctx.fillText('ENTRÉE DES LIVRAISONS', 512, 168, 920);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  return map;
}

/** Matières de la ruelle, par nom utilisé dans scene.js. Textures partagées avec les maisons et la rue. */
export function createMaterials(anisotropy) {
  const standard = (options) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, ...options });
  const wall = (name, options) => standard({ ...createSurface(name, anisotropy), ...options });
  const ground = (name, size) => standard({ ...createSurfaceMaps(name, size, anisotropy), roughness: 1 });
  return {
    brick: wall('brick'),
    greyBrick: wall('greyBrick'),
    plaster: wall('plaster'),
    stone: wall('stone'),
    paint: wall('paint', { roughness: 0.55 }),
    cloth: standard({ side: THREE.DoubleSide }),
    asphalt: ground('asphalt', 1024),
    paving: ground('paving', 1024),
    kerb: ground('kerb', 512),
    iron: standard({ ...createSurfaceMaps('iron', 512, anisotropy), metalness: 0.5 }),
    glass: standard({ map: createInteriors(anisotropy), roughness: 0.05, metalness: 0.45 }),
    sign: standard({ map: createSign(anisotropy), roughness: 0.6 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
}
