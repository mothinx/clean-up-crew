import { clamp, createContext, eachPixel, getNoises, mix, mixColor, readPixels, sampler, setColor, SIZE, smooth } from './brushes.js';

function paint(layers, random) {
  const { large, fine } = getNoises();
  const shape = sampler(large, random);
  const grit = sampler(fine, random);
  const white = createContext();
  const dark = createContext();

  for (let i = 0; i < 26; i++) {
    const x = SIZE * (0.17 + random() * 0.66);
    const y = SIZE * (0.14 + random() * 0.58);
    const radius = 7 + random() ** 1.5 * 21;
    white.fillStyle = white.strokeStyle = '#fff';
    white.beginPath();
    white.ellipse(x, y, radius, radius * (0.75 + random() * 0.4), random() * Math.PI, 0, Math.PI * 2);
    white.fill();
    // Éclats en étoile autour de l'impact.
    for (let ray = 0; ray < 13; ray++) {
      const angle = random() * Math.PI * 2;
      const reach = radius * (1.1 + random() * 0.8);
      const tip = [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
      white.lineWidth = 1.5 + random() * radius * 0.22;
      white.beginPath();
      white.moveTo(x, y);
      white.lineTo(...tip);
      white.stroke();
      white.beginPath();
      white.arc(...tip, white.lineWidth * (0.6 + random() * 0.5), 0, Math.PI * 2);
      white.fill();
    }
    // Coulure vers le bas pour les plus grosses.
    if (radius > 14) {
      const length = radius * (1.5 + random() * 3);
      white.lineWidth = radius * (0.22 + random() * 0.2);
      white.beginPath();
      white.moveTo(x, y);
      white.lineTo(x + (random() - 0.5) * 6, Math.min(SIZE * 0.92, y + length));
      white.stroke();
    }
    dark.fillStyle = `rgba(255,255,255,${0.6 + random() * 0.4})`;
    dark.beginPath();
    dark.ellipse(x + (random() - 0.5) * radius * 0.6, y + (random() - 0.5) * radius * 0.6,
      radius * (0.25 + random() * 0.25), radius * (0.18 + random() * 0.2), random() * Math.PI, 0, Math.PI * 2);
    dark.fill();
  }

  const splats = readPixels(white);
  const cores = readPixels(dark);
  eachPixel((i, x, y, nx, ny, border) => {
    const n = shape(x, y);
    const f = grit(x, y);
    const splat = splats[i * 4 + 3] / 255 * border;
    const core = cores[i * 4 + 3] / 255 * smooth(0.15, 0.5, f + n * 0.4) * splat;
    const film = smooth(-0.1, 0.5, 0.62 - Math.hypot(nx, ny) + (n - 0.5) * 1.1) * (0.1 + 0.3 * f) * border;
    const chalk = mixColor([186, 184, 168], [238, 237, 226], clamp(f * 0.8 + n * 0.4));
    const color = mixColor([126, 122, 104], mixColor(chalk, [74, 74, 52], core), splat);
    setColor(layers, i, color, Math.max(film, splat * 0.97));
    layers.height[i] = splat * (0.3 + 0.35 * f + 0.35 * core);
    layers.resist[i] = splat * clamp(0.35 + 0.4 * n + 0.4 * core);
    layers.rough[i] = mix(1, 0.75, core);
  });
}

export const droppings = {
  name: 'Fientes de pigeon',
  toughName: 'Fientes séchées',
  tool: 'mop',
  bump: 4,
  paint,
};
