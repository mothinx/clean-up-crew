import { createPieces, css, eachPixel, getNoises, mix, mixColor, sampler, setColor, SIZE, smooth } from './brushes.js';

const COLORS = [[214, 128, 146], [205, 198, 184], [150, 186, 160], [58, 54, 54], [188, 178, 166], [226, 158, 170]];

/** Contour d'un chewing-gum écrasé : un rond irrégulier. */
function blobPath(ctx, bumps, scale) {
  ctx.beginPath();
  bumps.forEach((radius, i) => {
    const next = bumps[(i + 1) % bumps.length];
    const at = (turn, r) => [Math.cos(turn / bumps.length * Math.PI * 2) * r * scale, Math.sin(turn / bumps.length * Math.PI * 2) * r * scale];
    const middle = at(i + 0.5, (radius + next) / 2);
    if (i === 0) ctx.moveTo(...at(-0.5, (radius + bumps.at(-1)) / 2));
    ctx.quadraticCurveTo(...at(i, radius * 1.05), ...middle);
  });
  ctx.closePath();
}

function paint(layers, random) {
  const { large, fine } = getNoises();
  const shape = sampler(large, random);
  const grit = sampler(fine, random);
  const pieces = createPieces();
  const { color, relief } = pieces;

  for (let i = 0; i < 46; i++) {
    const angle = random() * Math.PI * 2;
    const distance = random() ** 0.6 * 0.82;
    const x = (1 + Math.cos(angle) * distance) * SIZE / 2;
    const y = (1 + Math.sin(angle) * distance) * SIZE / 2;
    const radius = 7 + random() * 11;
    const bumps = Array.from({ length: 9 }, () => radius * (0.78 + random() * 0.44));
    const base = COLORS[Math.floor(random() * COLORS.length)];
    pieces.moveTo(x, y, random() * Math.PI * 2);

    // Bord noirci par les semelles, puis la gomme.
    color.fillStyle = 'rgba(24,21,20,.35)';
    blobPath(color, bumps, 1.13);
    color.fill();
    const gradient = color.createRadialGradient(-radius * 0.2, -radius * 0.2, 0, 0, 0, radius * 1.15);
    gradient.addColorStop(0, css(base.map((c) => Math.min(255, c * 1.1))));
    gradient.addColorStop(0.65, css(base));
    gradient.addColorStop(1, css(base.map((c) => c * 0.55)));
    color.fillStyle = gradient;
    blobPath(color, bumps, 1);
    color.fill();

    // Un chewing-gum entier a la même résistance : il se décolle d'un coup.
    const resist = Math.floor(110 + random() * 145);
    const dome = relief.createRadialGradient(0, 0, 0, 0, 0, radius * 1.15);
    dome.addColorStop(0, `rgb(170,${resist},0)`);
    dome.addColorStop(0.7, `rgb(225,${resist},0)`);
    dome.addColorStop(1, `rgb(70,${resist},0)`);
    relief.fillStyle = dome;
    blobPath(relief, bumps, 1.05);
    relief.fill();
  }

  const read = pieces.read();
  eachPixel((i, x, y, nx, ny, border) => {
    const f = grit(x, y);
    const gum = read(i);
    const body = 0.7 - Math.hypot(nx, ny) + (shape(x, y) - 0.5) * 1.1;
    const film = smooth(-0.15, 0.5, body) * (0.2 + 0.35 * f) * border;
    const alpha = gum.alpha + film * (1 - gum.alpha);
    const own = alpha > 0 ? gum.alpha / alpha : 0;
    const dirt = 0.72 + 0.4 * f;
    setColor(layers, i, mixColor([50, 45, 41], gum.color.map((c) => c * dirt), own), alpha);
    layers.height[i] = gum.height * gum.solid * 0.9;
    layers.resist[i] = mix(f * 0.3, gum.resist, gum.solid);
    layers.rough[i] = mix(1, 0.55, gum.solid);
  });
}

export const gum = {
  name: 'Chewing-gums',
  toughName: 'Chewing-gums tenaces',
  tool: 'washer',
  bump: 5,
  paint,
};
