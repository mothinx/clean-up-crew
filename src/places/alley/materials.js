import * as THREE from 'three';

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

/** Matières de la ruelle, par nom utilisé dans scene.js. Tout vient du quartier, sauf l'enseigne. */
export function createMaterials({ houses, street }, anisotropy) {
  const standard = (options) => new THREE.MeshStandardMaterial({ vertexColors: true, ...options });
  // Mêmes textures que la rue, sans son usure ni ses passages piétons, avec l'ombre au pied des murs.
  const ground = ({ map, normalMap, roughnessMap }, options) => standard({ map, normalMap, roughnessMap, ...options });
  const { brick, greyBrick, plaster, stone, paint, glass } = houses;
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  glow.userData.glow = 0xffd9a0;
  return {
    brick, greyBrick, plaster, stone, paint, glass, glow,
    cloth: standard({ side: THREE.DoubleSide, roughness: 0.92 }),
    asphalt: ground(street.road),
    paving: ground(street.paving),
    kerb: ground(street.kerb),
    iron: ground(street.iron, { metalness: 0.5 }),
    sign: standard({ map: createSign(anisotropy), roughness: 0.6 }),
  };
}
