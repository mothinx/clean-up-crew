import * as THREE from 'three';
import { createRandom } from '../../random.js';

// Enseignes, affiches et vitrines : une seule image, découpée en zones.
const SIZE = 1024;
export const NAVY = 0x17335c;
export const GOLD = 0xf0b323;
const css = (color) => `#${color.toString(16).padStart(6, '0')}`;
const FONT = '"Arial Black", "Liberation Sans", Arial, sans-serif';

/** Zones de l'image, en pixels : x, y, largeur, hauteur. */
const REGIONS = {
  brand: [0, 0, 1024, 128],
  window: [0, 132, 600, 256],
  door: [604, 132, 260, 256],
  poster: [868, 132, 156, 256],
  totem: [0, 392, 330, 632],
  screen: [334, 392, 220, 260],
  wash: [558, 392, 466, 120],
  gas: [558, 516, 230, 120],
  ice: [792, 516, 232, 120],
  washRules: [334, 656, 220, 300],
};

/** Panneau plat, tourné vers +Z, qui montre une zone de l'image. */
export function panel(name, width, height) {
  const [x, y, w, h] = REGIONS[name];
  const geometry = new THREE.PlaneGeometry(width, height);
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / SIZE, 1 - (y + (1 - uv.getY(i)) * h) / SIZE);
  return geometry;
}

function text(ctx, value, x, y, size, color, { align = 'center', width } = {}) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y, width);
}

function fill(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Goutte d'essence dorée, le logo de la station. */
function logo(ctx, x, y, size) {
  ctx.fillStyle = css(GOLD);
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.bezierCurveTo(x + size * 0.25, y - size * 0.45, x + size * 0.62, y - size * 0.1, x + size * 0.62, y + size * 0.3);
  ctx.arc(x, y + size * 0.3, size * 0.62, 0, Math.PI);
  ctx.bezierCurveTo(x - size * 0.62, y - size * 0.1, x - size * 0.25, y - size * 0.45, x, y - size);
  ctx.fill();
}

/** Intérieur de la boutique : néons, fond clair et rayons garnis. */
function shelves(ctx, w, h, random) {
  const light = ctx.createLinearGradient(0, 0, 0, h);
  light.addColorStop(0, '#5d6a70');
  light.addColorStop(0.4, '#4a5357');
  light.addColorStop(1, '#23282b');
  fill(ctx, light, 0, 0, w, h);
  for (let x = 20; x < w; x += 150) fill(ctx, '#e9f1f0', x, 16, 96, 6);
  const goods = ['#b5443a', '#d99a2b', '#3f7d58', '#3d6a9e', '#d8d2c2', '#7d4a7e', '#c9682f'];
  for (let y = 78; y < h; y += 44) {
    for (let x = 6; x < w - 8;) {
      const width = 7 + random() * 12;
      const height = 16 + random() * 17;
      ctx.globalAlpha = 0.5 + random() * 0.35;
      if (random() > 0.12) fill(ctx, goods[Math.floor(random() * goods.length)], x, y + 36 - height, width, height);
      x += width + 2;
    }
    ctx.globalAlpha = 1;
    fill(ctx, '#8f979a', 0, y + 36, w, 4);
  }
  // Reflet du ciel dans la vitre.
  const glare = ctx.createLinearGradient(0, 0, w, h);
  glare.addColorStop(0.2, 'rgba(205,220,228,0)');
  glare.addColorStop(0.3, 'rgba(205,220,228,.22)');
  glare.addColorStop(0.42, 'rgba(205,220,228,.06)');
  glare.addColorStop(0.5, 'rgba(205,220,228,.2)');
  glare.addColorStop(0.6, 'rgba(205,220,228,0)');
  fill(ctx, glare, 0, 0, w, h);
}

const PAINTERS = {
  brand(ctx, w, h) {
    fill(ctx, css(NAVY), 0, 0, w, h);
    logo(ctx, 262, 64, 44);
    text(ctx, 'POMPIDOR', 562, 66, 76, '#f6f3ea', { width: 480 });
  },
  window: shelves,
  door(ctx, w, h, random) {
    shelves(ctx, w, h, random);
    fill(ctx, '#c9ced0', w / 2 - 4, 0, 8, h);
    fill(ctx, '#e8ebec', w / 2 - 22, h * 0.45, 7, 60);
    fill(ctx, '#e8ebec', w / 2 + 15, h * 0.45, 7, 60);
    fill(ctx, '#2f7d4f', 26, 66, 78, 30);
    text(ctx, 'OUVERT', 65, 82, 17, '#fff');
  },
  poster(ctx, w, h) {
    fill(ctx, '#f3ead6', 0, 0, w, h);
    fill(ctx, '#a8442f', 0, 0, w, 62);
    text(ctx, 'CAFÉ', w / 2, 34, 42, '#fff');
    ctx.fillStyle = '#5a3a28';
    ctx.beginPath();
    ctx.ellipse(w / 2, 128, 42, 38, 0, 0, Math.PI);
    ctx.fill();
    fill(ctx, '#5a3a28', w / 2 - 42, 112, 84, 17);
    text(ctx, '1,20 €', w / 2, 212, 40, '#a8442f', { width: w - 20 });
  },
  totem(ctx, w, h) {
    fill(ctx, css(NAVY), 0, 0, w, h);
    logo(ctx, w / 2, 92, 68);
    text(ctx, 'POMPIDOR', w / 2, 184, 48, '#f6f3ea', { width: w - 40 });
    fill(ctx, css(GOLD), 0, 218, w, 10);
    [['SP95', '1,849'], ['SP98', '1,919'], ['E85', '0,899'], ['GAZOLE', '1,729']].forEach(([name, price], row) => {
      const y = 280 + row * 92;
      fill(ctx, '#0b1420', 14, y - 38, w - 28, 76);
      text(ctx, name, 26, y, 30, '#f6f3ea', { align: 'left', width: 122 });
      text(ctx, price, w - 24, y, 46, '#ffd35a', { align: 'right', width: 150 });
    });
  },
  screen(ctx, w, h) {
    fill(ctx, '#dfe3e2', 0, 0, w, h);
    fill(ctx, '#14202a', 16, 14, w - 32, 116);
    [['25,00', '€'], ['13,52', 'L']].forEach(([value, unit], row) => {
      text(ctx, value, w - 62, 45 + row * 54, 38, '#b8d9a8', { align: 'right' });
      text(ctx, unit, w - 34, 45 + row * 54, 28, '#b8d9a8');
    });
    [['95', '#3f8f56'], ['98', '#2f6d42'], ['85', '#3d6a9e'], ['D', '#2b2b2b']].forEach(([name, color], i) => {
      fill(ctx, color, 16 + i * 48, 146, 42, 42);
      text(ctx, name, 37 + i * 48, 168, 24, '#fff');
    });
    text(ctx, 'NE PAS FUMER', w / 2, 226, 22, '#a8332a', { width: w - 30 });
  },
  wash(ctx, w, h) {
    fill(ctx, '#2a7f9e', 0, 0, w, h);
    fill(ctx, '#f6f3ea', 0, h - 12, w, 12);
    text(ctx, 'LAVAGE AUTO', w / 2, 54, 58, '#f6f3ea', { width: w - 40 });
  },
  gas(ctx, w, h) {
    fill(ctx, css(GOLD), 0, 0, w, h);
    text(ctx, 'GAZ', w / 2, h / 2 + 4, 76, css(NAVY));
  },
  ice(ctx, w, h) {
    fill(ctx, '#d6ecf3', 0, 0, w, h);
    text(ctx, 'GLACES', w / 2, h / 2 + 4, 50, '#2a6f96', { width: w - 24 });
  },
  washRules(ctx, w, h) {
    fill(ctx, '#f3f1ea', 0, 0, w, h);
    fill(ctx, '#2a7f9e', 0, 0, w, 52);
    text(ctx, 'TARIFS', w / 2, 28, 32, '#fff');
    [['Express', '6 €'], ['Brillant', '9 €'], ['Royal', '14 €']].forEach(([name, price], row) => {
      text(ctx, name, 14, 96 + row * 68, 27, '#24343c', { align: 'left', width: 122 });
      text(ctx, price, w - 14, 96 + row * 68, 32, '#2a7f9e', { align: 'right' });
    });
  },
};

export function createSignTexture(anisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const random = createRandom(95);
  for (const [name, [x, y, w, h]] of Object.entries(REGIONS)) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    PAINTERS[name](ctx, w, h, random);
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}
