import { BLACK, GOLD, assemble, box, cylinder, part, ring } from './parts.js';

const towardsZ = [Math.PI / 2, 0, 0];
const hand = (length, angle) => part(box(0.007, length, 0.002).translate(0, length / 2, 0.0175), BLACK, { turn: [0, 0, angle] });

export const watch = {
  id: 'montre',
  name: 'Montre à gousset',
  icon: '⌚',
  description: 'Arrêtée sur 5 h 12. Elle a raison deux fois par jour.',
  reward: 80,
  build: () => assemble([
    part(cylinder(0.08, 0.08, 0.026), GOLD, { turn: towardsZ }),
    part(ring(0.078, 0.01), GOLD, { at: [0, 0, 0.008] }),
    part(cylinder(0.07, 0.07, 0.004), 0xf6f0de, { at: [0, 0, 0.0135], turn: towardsZ }),
    ...Array.from({ length: 12 }, (_, hour) =>
      part(box(0.005, hour % 3 ? 0.008 : 0.016, 0.002).translate(0, 0.057, 0.0165), BLACK, { turn: [0, 0, (hour * Math.PI) / 6] })),
    hand(0.034, -2.72),
    hand(0.05, -1.26),
    part(cylinder(0.012, 0.012, 0.024), GOLD, { at: [0, 0.098, 0] }),
    part(ring(0.02, 0.004), GOLD, { at: [0, 0.126, 0] }),
    ...Array.from({ length: 7 }, (_, link) =>
      part(ring(0.012, 0.003), GOLD, { at: [0.012 + link * 0.017, 0.144 + Math.sin(link) * 0.008, 0], turn: [link % 2 ? 1.2 : 0, 0, 0] })),
  ], [-Math.PI / 2 + 0.4, 0, 0]),
};
