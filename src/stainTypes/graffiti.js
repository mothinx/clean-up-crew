import { clamp, createContext, css, eachPixel, getNoises, mix, readPixels, sampler, setColor, SIZE, smooth } from './brushes.js';

// Lettres tracées à la bombe : des traits, dans une case de 1 × 1. Aucune police n'est nécessaire,
// le graffiti est donc le même sur tous les ordinateurs.
const curve = (cx, cy, rx, ry, from, to) => Array.from({ length: 13 }, (_, i) => {
  const angle = (from + ((to - from) * i) / 12) * Math.PI / 180;
  return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
});
const LETTERS = {
  A: [[[0.02, 1], [0.5, 0], [0.98, 1]], [[0.22, 0.66], [0.8, 0.66]]],
  B: [[[0.08, 1], [0.08, 0], [0.5, 0], ...curve(0.5, 0.24, 0.36, 0.24, -90, 90), [0.1, 0.48]],
    [[0.5, 0.48], ...curve(0.52, 0.74, 0.42, 0.26, -90, 90), [0.08, 1]]],
  C: [curve(0.55, 0.5, 0.5, 0.5, -48, -312)],
  E: [[[0.95, 0], [0.08, 0], [0.08, 1], [0.98, 1]], [[0.08, 0.48], [0.8, 0.48]]],
  H: [[[0.06, 0], [0.06, 1]], [[0.94, 0], [0.94, 1]], [[0.06, 0.5], [0.94, 0.5]]],
  K: [[[0.08, 0], [0.08, 1]], [[0.92, 0], [0.12, 0.54], [0.98, 1]]],
  L: [[[0.1, 0], [0.1, 1], [0.95, 1]]],
  N: [[[0.05, 1], [0.05, 0], [0.95, 1], [0.95, 0]]],
  O: [curve(0.5, 0.5, 0.5, 0.5, -90, 270)],
  P: [[[0.08, 1], [0.08, 0], [0.5, 0], ...curve(0.5, 0.28, 0.42, 0.28, -90, 90), [0.1, 0.56]]],
  R: [[[0.08, 1], [0.08, 0], [0.5, 0], ...curve(0.5, 0.26, 0.4, 0.26, -90, 90), [0.1, 0.52]], [[0.42, 0.52], [0.98, 1]]],
  S: [[...curve(0.5, 0.25, 0.42, 0.25, -30, -270), ...curve(0.5, 0.75, 0.44, 0.25, -90, 150)]],
  U: [[[0.06, 0], [0.06, 0.58], ...curve(0.5, 0.58, 0.44, 0.42, 180, 0), [0.94, 0]]],
  Z: [[[0.05, 0], [0.95, 0], [0.05, 1], [0.97, 1]]],
};

function paintGraffiti(layers, random, { text, paint }) {
  const { large, fine } = getNoises();
  const wear = sampler(large, random);
  const pores = sampler(fine, random);
  const ink = [26, 23, 32];
  const ctx = createContext();
  const relief = createContext();

  const pitch = 408 / text.length;
  const width = pitch * 0.68;
  const strokes = [...text].flatMap((letter, index) => {
    const height = 150 + random() * 26;
    const left = 52 + index * pitch + (pitch - width) / 2;
    const top = SIZE / 2 - height / 2 + (index % 2 ? 9 : -9) - (index - text.length / 2) * 7;
    const lean = -10 - random() * 14;
    return LETTERS[letter].map((points) => points.map(([x, y]) => [left + x * width + (0.5 - y) * -lean, top + y * height]));
  });
  const trace = (target, dx = 0, dy = 0) => {
    target.beginPath();
    for (const points of strokes) points.forEach(([x, y], i) => (i ? target.lineTo(x + dx, y + dy) : target.moveTo(x + dx, y + dy)));
    target.stroke();
  };
  const spray = (color, count, spread, size, alpha) => {
    ctx.fillStyle = css(color, alpha);
    for (let i = 0; i < count; i++) {
      const points = strokes[Math.floor(random() * strokes.length)];
      const k = Math.floor(random() * (points.length - 1));
      const t = random();
      const angle = random() * Math.PI * 2;
      const distance = (random() + random() + random()) / 3 * spread;
      ctx.beginPath();
      ctx.arc(mix(points[k][0], points[k + 1][0], t) + Math.cos(angle) * distance,
        mix(points[k][1], points[k + 1][1], t) + Math.sin(angle) * distance, size * (0.4 + random()), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // Brouillard de peinture autour du tracé, puis l'ombre, le contour et le remplissage.
  spray(paint, 260, 62, 17, 0.035);
  spray(paint, 900, 78, 1.1, 0.4);
  const thickness = Math.min(27, pitch * 0.29);
  ctx.strokeStyle = css(ink);
  ctx.lineWidth = thickness + 15;
  trace(ctx, 7, 8);
  trace(ctx);
  spray(ink, 500, 36, 1, 0.5);
  const fill = ctx.createLinearGradient(0, 160, 0, 350);
  fill.addColorStop(0, css(paint.map((c) => Math.min(255, c * 1.12 + 46))));
  fill.addColorStop(0.55, css(paint));
  fill.addColorStop(1, css(paint.map((c) => c * 0.62)));
  ctx.strokeStyle = fill;
  ctx.lineWidth = thickness;
  trace(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([24, 60, 7, 90]);
  trace(ctx, -thickness * 0.2, -thickness * 0.22);
  ctx.setLineDash([]);

  // Coulures : un filet fin qui finit par une goutte.
  relief.strokeStyle = 'rgba(255,255,255,.45)';
  relief.lineWidth = thickness + 13;
  trace(relief);
  for (let i = 0; i < 9; i++) {
    const points = strokes[Math.floor(random() * strokes.length)];
    const [x, y] = points.reduce((low, point) => (point[1] > low[1] ? point : low));
    const start = x + (random() - 0.5) * thickness;
    const end = Math.min(478, y + thickness / 2 + 14 + random() ** 1.6 * 105);
    const radius = 1.3 + random() * 1.3;
    const color = random() < 0.6 ? css(ink) : css(paint.map((c) => c * 0.7));
    for (const target of [ctx, relief]) {
      target.strokeStyle = target.fillStyle = target === ctx ? color : '#fff';
      target.lineWidth = radius * 1.5;
      target.beginPath();
      target.moveTo(start, y);
      target.lineTo(start, end);
      target.stroke();
      target.beginPath();
      target.ellipse(start, end, radius * 1.3, radius * 2.2, 0, 0, Math.PI * 2);
      target.fill();
    }
  }

  const pixels = readPixels(ctx);
  const levels = readPixels(relief);
  eachPixel((i, x, y, _nx, _ny, border) => {
    const j = i * 4;
    const f = pores(x, y);
    const w = wear(x, y);
    // La peinture ne remplit pas les pores du mur, et s'use par endroits.
    const hold = 1 - 0.7 * smooth(0.7, 1, f * 0.72 + w * 0.42);
    const tone = 0.86 + 0.16 * w + 0.1 * f;
    setColor(layers, i, [pixels[j] * tone, pixels[j + 1] * tone, pixels[j + 2] * tone], pixels[j + 3] / 255 * hold * border);
    layers.height[i] = levels[j + 3] / 255 * 0.3 * hold;
    layers.resist[i] = clamp(1.25 - f * 0.75 - w * 0.5);
    layers.rough[i] = 0.55 + 0.35 * f;
  });
}

export const graffiti = {
  name: 'Graffiti',
  toughName: 'Graffiti tenace',
  tool: 'washer',
  bump: 2,
  paint: paintGraffiti,
};
