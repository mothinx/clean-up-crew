import { clamp, createContext, css, eachPixel, getNoises, mix, mixColor, readPixels, sampler, setColor, SIZE, smooth } from './brushes.js';

function drawSun(ctx) {
  ctx.beginPath();
  ctx.arc(0, 6, 46, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 16; i++) {
    const angle = i / 16 * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 54, 6 + Math.sin(angle) * 54);
    ctx.lineTo(Math.cos(angle) * 68, 6 + Math.sin(angle) * 68);
    ctx.stroke();
  }
}

/** Tête de chat vue de face. */
function drawCat(ctx) {
  ctx.beginPath();
  ctx.ellipse(0, 16, 56, 46, 0, 0, Math.PI * 2);
  for (const side of [-1, 1]) {
    ctx.moveTo(side * 54, 10);
    ctx.lineTo(side * 50, -58);
    ctx.lineTo(side * 12, -26);
  }
  ctx.fill();
  ctx.beginPath();
  for (const side of [-1, 1]) {
    for (const drop of [-6, 4, 14]) {
      ctx.moveTo(side * 48, 28 + drop * 0.5);
      ctx.lineTo(side * 84, 26 + drop);
    }
  }
  ctx.stroke();
}

// `draw` : le motif du milieu, à l'encre.
const POSTERS = [
  { paper: [232, 190, 60], ink: [38, 32, 40], title: 'BROCANTE', draw: drawSun, lines: ['DIMANCHE', 'PLACE DU MARCHÉ'] },
  { paper: [196, 62, 52], ink: [246, 236, 214], title: 'CONCERT', draw: drawSun, lines: ['CE SOIR 21 H', 'ENTRÉE LIBRE'] },
  { paper: [228, 224, 210], ink: [36, 40, 52], title: 'CHAT PERDU', draw: drawCat, lines: ['RÉPOND AU NOM', 'DE MOQUETTE'] },
  { paper: [62, 122, 142], ink: [244, 238, 220], title: 'GRAND BAL', draw: drawSun, lines: ['SAMEDI 20 H', 'SALLE DES FÊTES'] },
];
const WIDTH = 218;
const HEIGHT = 306;

function printPoster(ctx, { paper, ink, title, draw, lines }) {
  ctx.fillStyle = css(paper);
  ctx.fillRect(-WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT);
  ctx.strokeStyle = ctx.fillStyle = css(ink);
  ctx.lineWidth = 4;
  ctx.strokeRect(-WIDTH / 2 + 10, -HEIGHT / 2 + 10, WIDTH - 20, HEIGHT - 20);
  ctx.textAlign = 'center';
  ctx.font = '900 40px "Arial Black", Arial, sans-serif';
  ctx.fillText(title, 0, -HEIGHT / 2 + 62, WIDTH - 36);
  draw(ctx);
  ctx.font = '700 23px Arial, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 0, HEIGHT / 2 - 50 + i * 27, WIDTH - 40));
}

function paint(layers, random) {
  const { large, fine } = getNoises();
  const glue = sampler(large, random);
  const grit = sampler(fine, random);
  const first = Math.floor(random() * POSTERS.length);

  // Trois affiches qui se chevauchent, chacune arrachée à sa façon.
  const sheets = [[0.31, 0.4], [0.68, 0.45], [0.47, 0.61]].map(([x, y], index) => {
    const ctx = createContext();
    ctx.translate(SIZE * x, SIZE * y);
    ctx.rotate((random() - 0.5) * 0.24);
    printPoster(ctx, POSTERS[(first + index) % POSTERS.length]);
    return { pixels: readPixels(ctx), tear: sampler(large, random), resist: 0.45 + random() * 0.4 };
  });

  eachPixel((i, x, y, nx, ny, border) => {
    const j = i * 4;
    const f = grit(x, y);
    // Restes de colle sale sous les affiches.
    let alpha = smooth(-0.05, 0.4, 0.78 - Math.max(Math.abs(nx), Math.abs(ny)) + (glue(x, y) - 0.5) * 0.7) * (0.15 + 0.35 * f) * border;
    let color = [112, 104, 88];
    let height = 0;
    let resist = f * 0.3;
    sheets.forEach(({ pixels, tear, resist: hold }, level) => {
      const sheet = pixels[j + 3] / 255 * border;
      if (sheet === 0) return;
      const torn = tear(x, y) + (f - 0.5) * 0.07;
      const paper = smooth(0.3, 0.33, torn) * sheet;
      // Le long de la déchirure, l'encre part et laisse voir la pâte blanche du papier.
      const print = smooth(0.35, 0.39, torn);
      const wrinkle = tear(x * 3, y * 3);
      const tone = 0.74 + 0.2 * wrinkle + 0.12 * f;
      const printed = [pixels[j] * tone, pixels[j + 1] * tone, pixels[j + 2] * tone];
      color = mixColor(color, mixColor([218 * tone, 212 * tone, 198 * tone], printed, print), paper);
      alpha = Math.max(alpha, paper);
      height = mix(height, 0.25 + level * 0.2 + wrinkle * 0.3, paper);
      resist = mix(resist, clamp(hold + (torn - 0.5) * 0.8), paper);
    });
    setColor(layers, i, color, alpha);
    layers.height[i] = height;
    layers.resist[i] = resist;
    layers.rough[i] = 0.85;
  });
}

export const poster = {
  name: 'Affiches déchirées',
  toughName: 'Affiches tenaces',
  tool: 'washer',
  bump: 4,
  paint,
};
