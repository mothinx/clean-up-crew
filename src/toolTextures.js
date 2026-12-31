import * as THREE from 'three';
import { createRandom } from './random.js';

// Matières des outils, dessinées par le code. Elles sont claires : la couleur vient des sommets.
const SIZE = 256;
const random = createRandom(21);

function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function fill(ctx, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, SIZE, SIZE);
}

const grey = (value, alpha) => `rgba(${value},${value},${value},${alpha})`;

const PAINTERS = {
  // Plastique moulé : grain fin et quelques rayures d'usage.
  plastic(ctx) {
    fill(ctx, '#ececec');
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = grey(random() < 0.5 ? 255 : 150, 0.22);
      ctx.fillRect(random() * SIZE, random() * SIZE, 1.5, 1.5);
    }
    for (let i = 0; i < 22; i++) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      ctx.strokeStyle = grey(random() < 0.6 ? 90 : 255, 0.15 + random() * 0.2);
      ctx.lineWidth = 0.6 + random();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (random() - 0.5) * 70, y + (random() - 0.5) * 24);
      ctx.stroke();
    }
  },
  // Métal brossé : stries autour du tube.
  metal(ctx) {
    fill(ctx, '#e4e4e4');
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = grey(random() < 0.5 ? 255 : 130, 0.05 + random() * 0.13);
      ctx.fillRect(0, random() * SIZE, SIZE, 0.5 + random() * 1.5);
    }
  },
  // Bois verni : veines dans la longueur (axe V) et deux nœuds.
  wood(ctx) {
    fill(ctx, '#e6e0d8');
    for (let i = 0; i < 190; i++) {
      const x = random() * SIZE;
      // Un nombre entier d'ondulations : la texture boucle sans couture.
      const waves = 1 + Math.floor(random() * 2);
      const phase = random() * 6;
      ctx.strokeStyle = `rgba(92,54,24,${0.07 + random() * 0.2})`;
      ctx.lineWidth = 0.6 + random() * 2.2;
      ctx.beginPath();
      for (let y = 0; y <= SIZE; y += 16) ctx.lineTo(x + Math.sin((y / SIZE) * Math.PI * 2 * waves + phase) * 4, y);
      ctx.stroke();
    }
    for (const [x, y] of [[70, 60], [180, 190]]) {
      for (let r = 9; r > 1; r -= 2) {
        ctx.strokeStyle = 'rgba(70,38,16,.4)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 0.7, r * 1.7, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  },
  // Fibres torsadées : franges de la serpillière et poils du balai.
  fiber(ctx) {
    fill(ctx, '#dedede');
    ctx.lineWidth = 9;
    for (let i = -8; i < 16; i++) {
      ctx.strokeStyle = grey(i % 2 ? 255 : 120, 0.5);
      ctx.beginPath();
      ctx.moveTo(0, i * 32);
      ctx.lineTo(SIZE, i * 32 + 128);
      ctx.stroke();
    }
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = grey(random() < 0.5 ? 255 : 90, 0.2);
      ctx.fillRect(random() * SIZE, random() * SIZE, 1, 5);
    }
  },
};

export const createToolTexture = (name) => paint(SIZE, SIZE, PAINTERS[name]);

/** Étiquette collée sur le flanc du nettoyeur haute pression. */
export const createLabelTexture = () => paint(256, 96, (ctx) => {
  ctx.fillStyle = '#20242a';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#f2b81f';
  ctx.fillRect(0, 68, 256, 6);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4f4f0';
  ctx.font = '900 34px "Arial Black", Arial, sans-serif';
  ctx.fillText('CLEAN UP', 128, 48, 236);
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText('150 BAR', 128, 91);
});

/** Ciel couvert, façades et bitume : ce que reflètent le métal et le plastique. */
export function createReflections() {
  const texture = paint(256, 128, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 64);
    sky.addColorStop(0, '#dfe5ea');
    sky.addColorStop(1, '#b4babe');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#5c5e5f';
    ctx.fillRect(0, 64, 256, 64);
    for (const [x, width, height, color] of [[14, 40, 14, '#7a5a50'], [70, 34, 20, '#a8a498'], [122, 44, 14, '#747270'], [190, 46, 19, '#7a5a50']]) {
      ctx.fillStyle = color;
      ctx.fillRect(x, 64 - height, width, height);
    }
  });
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}
