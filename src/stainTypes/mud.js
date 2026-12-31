import { clamp, createContext, eachPixel, getNoises, mix, mixColor, readPixels, sampler, setColor, SIZE, smooth } from './brushes.js';

function paint(layers, random) {
  const { large, fine } = getNoises();
  const shape = sampler(large, random);
  const lumps = sampler(large, random);
  const grit = sampler(fine, random);

  // Éclaboussures projetées vers l'extérieur, dessinées à part puis fondues dans la flaque.
  const splash = createContext();
  splash.fillStyle = '#fff';
  for (let i = 0; i < 75; i++) {
    const angle = random() * Math.PI * 2;
    const distance = 0.45 + random() * 0.45;
    const radius = (2 + random() ** 3 * 17) * (1.25 - distance);
    splash.beginPath();
    splash.ellipse((1 + Math.cos(angle) * distance) * SIZE / 2, (1 + Math.sin(angle) * distance) * SIZE / 2,
      radius * (1 + random()), radius, angle, 0, Math.PI * 2);
    splash.fill();
  }
  const drops = readPixels(splash);

  // Deux empreintes de semelle, enfoncées dans la boue.
  const steps = createContext();
  const heading = random() * Math.PI * 2;
  for (const side of [-1, 1]) {
    steps.setTransform(1, 0, 0, 1, SIZE / 2, SIZE / 2);
    steps.rotate(heading);
    steps.translate(side * 27, side * 42);
    steps.fillStyle = 'rgba(255,255,255,.45)';
    steps.beginPath();
    steps.ellipse(0, -14, 13, 22, 0, 0, Math.PI * 2);
    steps.ellipse(0, 21, 10, 11, 0, 0, Math.PI * 2);
    steps.fill();
    steps.strokeStyle = '#fff';
    steps.lineWidth = 3;
    for (let bar = -30; bar <= 28; bar += 6.5) {
      if (bar > 4 && bar < 12) continue;
      const half = bar < 6 ? 9 : 6;
      steps.beginPath();
      steps.moveTo(-half, bar + 2);
      steps.lineTo(0, bar - 1);
      steps.lineTo(half, bar + 2);
      steps.stroke();
    }
  }
  const prints = readPixels(steps);

  eachPixel((i, x, y, nx, ny, border) => {
    const n = shape(x, y);
    const l = lumps(x, y);
    const f = grit(x, y);
    const body = 0.72 - Math.hypot(nx, ny) + (n - 0.5) * 1.1;
    const drop = drops[i * 4 + 3] / 255;
    const print = prints[i * 4 + 3] / 255;
    const film = smooth(-0.12, 0.08, body + (f - 0.5) * 0.12);
    const thick = Math.max(smooth(0.02, 0.3, body), drop * 0.7) * border;
    const relief = clamp(thick * (0.45 + (l - 0.5) * 1.1 + 0.15) + (f - 0.5) * 0.16 * thick - print * 0.5 * thick);
    // Les bosses sèchent et s'éclaircissent, les creux restent sombres et mouillés.
    const dry = smooth(0.3, 0.95, relief + (f - 0.5) * 0.35);
    const color = mixColor(mixColor([84, 68, 52], [48, 35, 24], thick), [88, 71, 54], dry * 0.8);
    const grain = 0.88 + f * 0.24;
    setColor(layers, i, color.map((c) => c * grain), Math.max(film * (0.4 + 0.25 * f), thick * 0.97) * border);
    layers.height[i] = relief;
    layers.resist[i] = clamp(thick * 0.6 + relief * 0.5);
    layers.rough[i] = mix(0.34, 0.9, Math.max(dry, 1 - thick));
  });
}

export const mud = {
  name: 'Boue',
  toughName: 'Boue tenace',
  tool: 'mop',
  bump: 9,
  paint,
};
