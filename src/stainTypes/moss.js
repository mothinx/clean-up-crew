import { clamp, eachPixel, getNoises, mix, mixColor, sampler, setColor, smooth } from './brushes.js';

function paint(layers, random) {
  const { large, fine, cushions } = getNoises();
  const shape = sampler(large, random);
  const tint = sampler(large, random);
  const streak = sampler(large, random);
  const fuzz = sampler(fine, random);
  const cushion = sampler(cushions, random);
  eachPixel((i, x, y, nx, ny, border) => {
    const n = shape(x, y);
    const f = fuzz(x, y);
    const c = cushion(x, y);
    const body = 0.74 - Math.hypot(nx, ny * 0.95) + (n - 0.5) * 1.3;
    // La mousse forme des touffes, denses au cœur et éparses au bord.
    const density = smooth(-0.12, 0.5, body);
    const tuft = smooth(0.62, 0.8, density * 0.85 + c * 0.32 + (f - 0.5) * 0.35) * border;
    // Voile d'algues sombres, qui coule vers le bas du mur.
    const drip = smooth(0.45, 0.85, streak(x, y >> 4)) * clamp(ny + 0.35) * 0.95;
    const film = smooth(-0.2, 0.5, body + drip) * (0.45 + 0.4 * f) * 0.8 * border;
    const lit = clamp(c * 0.75 + (f - 0.5) * 0.9);
    const hue = smooth(0.35, 0.8, tint(x, y));
    const green = mixColor(mixColor([34, 44, 20], [52, 46, 24], hue), mixColor([104, 124, 48], [142, 136, 62], hue), lit);
    setColor(layers, i, mixColor([42, 46, 32], green, tuft), Math.max(film, tuft * 0.98));
    layers.height[i] = tuft * (0.35 + c * 0.45 + f * 0.3);
    layers.resist[i] = tuft * (0.35 + 0.65 * density) + (1 - tuft) * f * 0.3;
    layers.rough[i] = mix(0.75, 1, tuft);
  });
}

export const moss = {
  name: 'Mousse',
  toughName: 'Mousse tenace',
  tool: 'washer',
  bump: 5,
  paint,
};
