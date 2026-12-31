import * as THREE from 'three';
import { createToolMaterials } from '../tools/materials.js';
import { drawTexture } from './kit.js';

/** Carrelage du magasin : dalles de 60 cm, quatre par image. */
function floorTiles() {
  return drawTexture(512, 512, (ctx) => {
    const tones = ['#c9c8c2', '#c4c3bd', '#cdccc7', '#c6c5c1'];
    tones.forEach((tone, i) => {
      ctx.fillStyle = tone;
      ctx.fillRect((i % 2) * 256, Math.floor(i / 2) * 256, 256, 256);
    });
    for (let i = 0; i < 5200; i++) {
      // Suite pseudo-aléatoire : le même sol à chaque partie.
      const x = (i * 197.31) % 512;
      const y = (i * i * 0.137 + i * 71.7) % 512;
      ctx.fillStyle = i % 3 ? 'rgba(90,88,82,.16)' : 'rgba(255,255,255,.3)';
      ctx.fillRect(x, y, 1 + (i % 3), 1 + (i % 2));
    }
    ctx.strokeStyle = '#8d8b85';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, 256, 256);
    ctx.strokeRect(256, 256, 256, 256);
    ctx.strokeRect(0, 0, 512, 512);
  });
}

/** Matières de la base : celles des maisons (UV en mètres), des outils, et quelques-unes propres au magasin. */
export function createBaseMaterials(houses) {
  const { plastic, rubber, metal, wood, bristles, cotton } = createToolMaterials();
  const tile = floorTiles();
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  tile.repeat.setScalar(1 / 1.2);
  return {
    ...houses,
    plastic, rubber, metal, wood, bristles, cotton,
    matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    fabric: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, map: cotton.map, bumpMap: cotton.map, bumpScale: 0.6 }),
    tile: new THREE.MeshStandardMaterial({ map: tile, vertexColors: true, roughness: 0.35 }),
    light: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    clear: new THREE.MeshStandardMaterial({ color: 0xaebfc6, roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false }),
  };
}
