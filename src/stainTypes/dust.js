import { clamp, createContext, css, eachPixel, getNoises, mix, mixColor, readPixels, sampler, setColor, SIZE, smooth } from './brushes.js';

const LEAF_COLORS = [[158, 88, 34], [186, 130, 46], [104, 68, 38], [128, 116, 54], [140, 58, 30], [90, 74, 50]];

function leafPath(ctx, length, width, bend) {
  ctx.beginPath();
  ctx.moveTo(-length / 2, 0);
  ctx.bezierCurveTo(-length * 0.28, -width * 0.9 + bend, length * 0.15, -width * 0.65 + bend, length / 2, bend);
  ctx.bezierCurveTo(length * 0.15, width * 0.65 + bend, -length * 0.28, width * 0.9 + bend, -length / 2, 0);
}

function paint(layers, random) {
  const { large, fine } = getNoises();
  const shape = sampler(large, random);
  const grit = sampler(fine, random);
  const mottle = sampler(fine, random);
  const color = createContext();
  // Mêmes formes en niveaux : rouge = relief, vert = résistance au balai.
  const relief = createContext();
  const both = [color, relief];

  const place = (spread) => {
    const angle = random() * Math.PI * 2;
    const distance = random() ** 0.62 * spread;
    const x = (1 + Math.cos(angle) * distance) * SIZE / 2;
    const y = (1 + Math.sin(angle) * distance) * SIZE / 2;
    return [x, y, random() * Math.PI * 2];
  };
  const moveTo = ([x, y, angle]) => {
    for (const ctx of both) {
      ctx.setTransform(1, 0, 0, 1, x, y);
      ctx.rotate(angle);
    }
  };

  for (let i = 0; i < 9; i++) {
    moveTo(place(0.8));
    const length = 25 + random() * 45;
    const kink = (random() - 0.5) * 12;
    for (const ctx of both) {
      ctx.strokeStyle = ctx === color ? css([74, 56, 40]) : 'rgb(150,120,0)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-length / 2, 0);
      ctx.lineTo(0, kink);
      ctx.lineTo(length / 2, 0);
      ctx.moveTo(0, kink);
      ctx.lineTo(length * 0.2, kink + 9);
      ctx.stroke();
    }
  }

  for (let i = 0; i < 95; i++) {
    const spot = place(0.86);
    const length = 20 + random() * 20;
    const width = length * (0.36 + random() * 0.24);
    const bend = (random() - 0.5) * length * 0.25;
    const light = 0.75 + random() * 0.45;
    const base = LEAF_COLORS[Math.floor(random() * LEAF_COLORS.length)].map((c) => Math.min(255, c * light));

    // Ombre portée au sol, toujours du même côté.
    moveTo([spot[0] + 2.5, spot[1] + 3, spot[2]]);
    color.fillStyle = 'rgba(22,17,12,.4)';
    leafPath(color, length * 1.04, width * 1.04, bend);
    color.fill();

    moveTo(spot);
    const blade = color.createLinearGradient(0, -width * 0.6, 0, width * 0.6);
    blade.addColorStop(0, css(base.map((c) => c * 0.72)));
    blade.addColorStop(0.48, css(base));
    blade.addColorStop(0.52, css(base.map((c) => Math.min(255, c * 1.2))));
    blade.addColorStop(1, css(base.map((c) => c * 0.85)));
    color.fillStyle = blade;
    // Une feuille entière a la même résistance : elle part d'un coup, sans se dissoudre.
    const resist = Math.floor(70 + random() * 185);
    const curl = relief.createLinearGradient(0, -width * 0.6, 0, width * 0.6);
    curl.addColorStop(0, `rgb(255,${resist},0)`);
    curl.addColorStop(0.5, `rgb(120,${resist},0)`);
    curl.addColorStop(1, `rgb(235,${resist},0)`);
    relief.fillStyle = curl;
    for (const ctx of both) {
      leafPath(ctx, length, width, bend);
      ctx.fill();
    }

    color.strokeStyle = css(base.map((c) => c * 0.5), 0.8);
    color.lineWidth = 1.1;
    color.beginPath();
    color.moveTo(-length * 0.68, -bend * 0.4);
    color.quadraticCurveTo(0, bend * 0.25, length * 0.45, bend);
    color.stroke();
    color.lineWidth = 0.6;
    color.beginPath();
    for (let vein = -0.28; vein < 0.3; vein += 0.14) {
      for (const side of [-1, 1]) {
        color.moveTo(vein * length, bend * 0.3);
        color.lineTo((vein + 0.13) * length, bend * 0.5 + side * width * 0.34);
      }
    }
    color.stroke();
  }

  const leaves = readPixels(color);
  const levels = readPixels(relief);
  eachPixel((i, x, y, nx, ny, border) => {
    const f = grit(x, y);
    const body = 0.72 - Math.hypot(nx, ny) + (shape(x, y) - 0.5) * 1.1;
    const dust = clamp(smooth(-0.15, 0.45, body) * (0.3 + 0.6 * f)) * 0.8 * border;
    const leaf = leaves[i * 4 + 3] / 255;
    const solid = levels[i * 4 + 3] / 255;
    const speck = 0.82 + 0.36 * mottle(x, y);
    const sand = mixColor([112, 92, 66], [172, 150, 114], f);
    const alpha = leaf + dust * (1 - leaf);
    const own = alpha > 0 ? leaf / alpha : 0;
    const j = i * 4;
    setColor(layers, i, mixColor(sand, [leaves[j] * speck, leaves[j + 1] * speck, leaves[j + 2] * speck], own), alpha);
    layers.height[i] = mix(dust * f * 0.35, 0.35 + levels[j] / 255 * 0.5, solid);
    layers.resist[i] = mix(f * 0.5, levels[j + 1] / 255, solid);
    layers.rough[i] = mix(1, 0.72, solid);
  });
}

export const dust = {
  name: 'Poussière et feuilles',
  toughName: 'Feuilles tenaces',
  tool: 'broom',
  bump: 3.5,
  paint,
};
