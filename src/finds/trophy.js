import { GOLD, assemble, ball, box, lathe, part, ring } from './parts.js';

export const trophy = {
  id: 'coupe',
  name: 'Coupe de pétanque 1987',
  icon: '🏆',
  description: 'Deuxième place. On sent que ça n’est toujours pas passé.',
  reward: 100,
  build: () => assemble([
    part(box(0.15, 0.06, 0.15), 0x3b2417, { at: [0, 0.03, 0] }),
    part(box(0.09, 0.03, 0.003), GOLD, { at: [0, 0.032, 0.076] }),
    part(lathe([[0.055, 0.06], [0.05, 0.075], [0.016, 0.095], [0.014, 0.14], [0.03, 0.16], [0.075, 0.2], [0.09, 0.26], [0.094, 0.31], [0.086, 0.31], [0.08, 0.26], [0.06, 0.2], [0, 0.18]]), GOLD),
    ...[-1, 1].map((side) => part(ring(0.042, 0.008, Math.PI), GOLD, { at: [side * 0.085, 0.25, 0], turn: [0, 0, -side * Math.PI / 2] })),
    part(ball(0.052), 0x9aa1a7, { at: [0, 0.3, 0] }),
  ]),
};
