import { clamp, createContext, eachPixel, getNoises, mixColor, readPixels, sampler, setColor, SIZE, smooth } from './brushes.js';

/** Une toile : des rayons depuis un centre, reliés par des fils qui pendent un peu vers lui. */
function weave(ctx, random, cx, cy, radius) {
  const spokes = 13 + Math.floor(random() * 4);
  const start = random() * Math.PI * 2;
  const rays = Array.from({ length: spokes }, (_, i) => {
    const angle = start + (i + (random() - 0.5) * 0.45) / spokes * Math.PI * 2;
    return { x: Math.cos(angle), y: Math.sin(angle), length: radius * (0.8 + random() * 0.3) };
  });
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  for (const { x, y, length } of rays) {
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + x * length, cy + y * length);
  }
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let ring = 0.1; ring < 0.97; ring += 0.07) {
    rays.forEach((ray, i) => {
      if (random() < 0.09) return; // Fil cassé
      const next = rays[(i + 1) % spokes];
      const from = [cx + ray.x * ray.length * ring, cy + ray.y * ray.length * ring];
      const to = [cx + next.x * next.length * ring, cy + next.y * next.length * ring];
      const sag = 0.86;
      ctx.moveTo(...from);
      ctx.quadraticCurveTo(cx + ((from[0] + to[0]) / 2 - cx) * sag, cy + ((from[1] + to[1]) / 2 - cy) * sag + 2, ...to);
    });
  }
  ctx.stroke();
}

function paint(layers, random) {
  const { large, fine } = getNoises();
  const shape = sampler(large, random);
  const grit = sampler(fine, random);
  const web = createContext();
  web.strokeStyle = '#fff';
  weave(web, random, SIZE * 0.42, SIZE * 0.42, SIZE * 0.35);
  weave(web, random, SIZE * 0.68, SIZE * 0.68, SIZE * 0.21);
  weave(web, random, SIZE * 0.26, SIZE * 0.76, SIZE * 0.15);

  // Moucherons pris dans les fils.
  const flies = createContext();
  flies.fillStyle = '#fff';
  for (let i = 0; i < 16; i++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * SIZE * 0.27;
    flies.beginPath();
    flies.ellipse(SIZE * 0.44 + Math.cos(angle) * distance, SIZE * 0.44 + Math.sin(angle) * distance,
      2.5 + random() * 3, 1.6 + random() * 1.4, random() * Math.PI, 0, Math.PI * 2);
    flies.fill();
  }

  const threads = readPixels(web);
  const bugs = readPixels(flies);
  eachPixel((i, x, y, nx, ny, border) => {
    const f = grit(x, y);
    const body = 0.72 - Math.hypot(nx, ny) + (shape(x, y) - 0.5) * 0.9;
    // Poussière grise accrochée derrière les fils : elle les fait ressortir sur un mur clair.
    const film = smooth(-0.15, 0.55, body) * (0.42 + 0.35 * f) * border;
    const thread = threads[i * 4 + 3] / 255 * border;
    const bug = bugs[i * 4 + 3] / 255 * border;
    const lint = clamp(thread * (0.75 + 0.5 * f));
    const color = mixColor(mixColor([66, 62, 58], [226, 224, 216], lint), [24, 20, 18], bug);
    setColor(layers, i, color, Math.max(film, lint * 0.95, bug));
    layers.height[i] = lint * 0.6 + bug * 0.4;
    layers.resist[i] = clamp(0.15 + f * 0.3 + lint * 0.5);
    layers.rough[i] = 1;
  });
}

export const cobweb = {
  name: 'Toiles d’araignée',
  toughName: 'Vieilles toiles d’araignée',
  tool: 'broom',
  bump: 2,
  paint,
};
