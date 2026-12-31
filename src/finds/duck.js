import { BLACK, GOLD, assemble, ball, part } from './parts.js';

export const duck = {
  id: 'canard',
  name: 'Canard de bain doré',
  icon: '🦆',
  description: 'Il n’a jamais vu une baignoire. Il attend.',
  reward: 30,
  build: () => assemble([
    part(ball(0.1), GOLD, { at: [0, 0.08, 0], scale: [0.95, 0.8, 1.25] }),
    part(ball(0.035), GOLD, { at: [0, 0.115, -0.115], turn: [0.5, 0, 0], scale: [1.1, 0.7, 1.2] }),
    ...[-1, 1].map((side) => part(ball(0.05), GOLD, { at: [side * 0.085, 0.1, -0.01], scale: [0.4, 0.7, 1.3] })),
    part(ball(0.066), GOLD, { at: [0, 0.195, 0.06] }),
    part(ball(0.03), 0xe0641c, { at: [0, 0.185, 0.128], scale: [1.1, 0.4, 1.1] }),
    ...[-1, 1].map((side) => part(ball(0.011), BLACK, { at: [side * 0.036, 0.215, 0.11] })),
  ]),
};
