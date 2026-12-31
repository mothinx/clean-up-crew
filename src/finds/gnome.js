import { BLACK, assemble, ball, box, cylinder, lathe, part } from './parts.js';

const SKIN = 0xe7a98a;
const BLUE = 0x2f62a8;

export const gnome = {
  id: 'nain',
  name: 'Nain de jardin en fugue',
  icon: '🎅',
  description: 'Porté disparu depuis 2009. Il dit qu’il va bien.',
  reward: 35,
  build: () => assemble([
    ...[-1, 1].map((side) => part(ball(0.042), BLACK, { at: [side * 0.045, 0.03, 0.03], scale: [0.9, 0.75, 1.4] })),
    part(lathe([[0, 0.03], [0.085, 0.03], [0.1, 0.08], [0.09, 0.15], [0.055, 0.21], [0, 0.22]]), BLUE),
    part(cylinder(0.099, 0.101, 0.022), BLACK, { at: [0, 0.095, 0] }),
    part(box(0.034, 0.028, 0.012), 0xe8b32c, { at: [0, 0.095, 0.1] }),
    ...[-1, 1].map((side) => part(cylinder(0.022, 0.028, 0.11), BLUE, { at: [side * 0.095, 0.15, 0.02], turn: [-0.3, 0, side * 0.35] })),
    ...[-1, 1].map((side) => part(ball(0.024), SKIN, { at: [side * 0.112, 0.095, 0.04] })),
    part(ball(0.062), SKIN, { at: [0, 0.255, 0] }),
    part(ball(0.06), 0xf2efe8, { at: [0, 0.205, 0.038], scale: [0.95, 1.25, 0.6] }),
    part(ball(0.017), 0xd9826a, { at: [0, 0.256, 0.066] }),
    ...[-1, 1].map((side) => part(ball(0.008), BLACK, { at: [side * 0.025, 0.274, 0.056] })),
    part(lathe([[0, 0.28], [0.07, 0.28], [0.066, 0.3], [0.036, 0.38], [0.012, 0.45], [0, 0.46]]), 0xc22f2a),
  ]),
};
