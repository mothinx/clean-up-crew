import { createPieces, css, eachPixel, getNoises, mix, mixColor, sampler, setColor, SIZE, smooth } from './brushes.js';

// Verre de bouteille vert ou brun, et verre blanc.
const COLORS = [[46, 112, 62], [70, 140, 82], [122, 74, 30], [168, 190, 186], [196, 212, 208]];

function shardPath(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

function paint(layers, random) {
  const { large, fine } = getNoises();
  const shape = sampler(large, random);
  const grit = sampler(fine, random);
  const pieces = createPieces();
  const { color, relief } = pieces;

  for (let i = 0; i < 150; i++) {
    const angle = random() * Math.PI * 2;
    const distance = random() ** 0.75 * 0.84;
    const x = (1 + Math.cos(angle) * distance) * SIZE / 2;
    const y = (1 + Math.sin(angle) * distance) * SIZE / 2;
    // Beaucoup de miettes, quelques gros morceaux.
    const size = 4 + random() ** 2.5 * 27;
    const corners = 3 + Math.floor(random() * 3);
    const points = Array.from({ length: corners }, (_, k) => {
      const turn = (k + random() * 0.6) / corners * Math.PI * 2;
      return [Math.cos(turn) * size, Math.sin(turn) * size * (0.45 + random() * 0.45)];
    });
    const base = COLORS[Math.floor(random() * COLORS.length)];
    const turn = random() * Math.PI * 2;

    pieces.moveTo(x + 2, y + 3, turn);
    color.fillStyle = 'rgba(16,18,18,.45)';
    shardPath(color, points);
    color.fill();

    pieces.moveTo(x, y, turn);
    const glass = color.createLinearGradient(-size, -size * 0.6, size, size * 0.6);
    glass.addColorStop(0, css(base.map((c) => Math.min(255, c * 1.5 + 30))));
    glass.addColorStop(0.45, css(base));
    glass.addColorStop(0.5, css(base.map((c) => Math.min(255, c * 1.35 + 20))));
    glass.addColorStop(1, css(base.map((c) => c * 0.6)));
    color.fillStyle = glass;
    shardPath(color, points);
    color.fill();
    // Tranche du verre, qui accroche la lumière.
    color.strokeStyle = 'rgba(236,250,244,.8)';
    color.lineWidth = 1.3;
    color.stroke();

    // Un éclat entier a la même résistance : il part d'un coup.
    const resist = Math.floor(70 + random() * 185);
    const slope = relief.createLinearGradient(-size, 0, size, 0);
    slope.addColorStop(0, `rgb(255,${resist},0)`);
    slope.addColorStop(1, `rgb(120,${resist},0)`);
    relief.fillStyle = slope;
    shardPath(relief, points);
    relief.fill();
  }

  const read = pieces.read();
  eachPixel((i, x, y, nx, ny, border) => {
    const f = grit(x, y);
    const glass = read(i);
    const body = 0.66 - Math.hypot(nx, ny) + (shape(x, y) - 0.5) * 1.1;
    // Poudre de verre entre les éclats.
    const powder = smooth(-0.1, 0.5, body) * smooth(0.45, 0.85, f) * 0.6 * border;
    const alpha = glass.alpha + powder * (1 - glass.alpha);
    const own = alpha > 0 ? glass.alpha / alpha : 0;
    setColor(layers, i, mixColor([176, 190, 182], glass.color, own), alpha);
    layers.height[i] = mix(powder * 0.3, 0.3 + glass.height * 0.7, glass.solid);
    layers.resist[i] = mix(f * 0.4, glass.resist, glass.solid);
    layers.rough[i] = mix(0.7, 0.1, glass.solid);
  });
}

export const shards = {
  name: 'Bris de verre',
  toughName: 'Bris de verre incrustés',
  tool: 'broom',
  bump: 3,
  paint,
};
