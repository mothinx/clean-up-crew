import { clamp, createContext, eachPixel, getNoises, mix, mixColor, readPixels, sampler, setColor, SIZE, smooth } from './brushes.js';

/** Reflets arc-en-ciel d'une couche mince : la couleur tourne avec l'épaisseur. */
const rainbow = (t) => [0, 2.1, 4.2].map((shift) => 120 + 95 * Math.cos(t * Math.PI * 2 + shift));

function paint(layers, random) {
  const { large, fine } = getNoises();
  const shape = sampler(large, random);
  const swirl = sampler(large, random);
  const grit = sampler(fine, random);

  // Gouttes tombées autour de la flaque.
  const splash = createContext();
  splash.fillStyle = '#fff';
  for (let i = 0; i < 34; i++) {
    const angle = random() * Math.PI * 2;
    const distance = 0.5 + random() * 0.38;
    splash.beginPath();
    splash.arc((1 + Math.cos(angle) * distance) * SIZE / 2, (1 + Math.sin(angle) * distance) * SIZE / 2,
      2 + random() ** 3 * 13, 0, Math.PI * 2);
    splash.fill();
  }
  const drops = readPixels(splash);

  eachPixel((i, x, y, nx, ny, border) => {
    const f = grit(x, y);
    const body = 0.62 - Math.hypot(nx, ny) + (shape(x, y) - 0.5) * 0.9;
    const pool = Math.max(smooth(0, 0.09, body), drops[i * 4 + 3] / 255) * border;
    // Auréole bue par le sol, autour de la flaque.
    const halo = smooth(-0.24, 0.02, body) * (0.45 + 0.2 * f) * border;
    // Les reflets colorés suivent des courbes de niveau, surtout près du bord.
    const sheen = pool * smooth(0.55, 0.05, body) * smooth(0.35, 0.7, swirl(x, y));
    const black = mixColor([44, 38, 34], [13, 12, 14], pool);
    setColor(layers, i, mixColor(black, rainbow(body * 3.2 + swirl(x, y) * 2.4), sheen * 0.38), Math.max(halo, pool * 0.95));
    layers.height[i] = pool * 0.4;
    layers.resist[i] = clamp(pool * (0.45 + 0.55 * smooth(0, 0.5, body)));
    layers.rough[i] = mix(0.8, 0.12, pool);
  });
}

export const oil = {
  name: 'Flaque d’huile',
  toughName: 'Huile tenace',
  tool: 'mop',
  bump: 4,
  paint,
};
