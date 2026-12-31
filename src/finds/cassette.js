import { BLACK, assemble, box, cylinder, part } from './parts.js';

const reel = (x, color, radius, z) => part(cylinder(radius, radius, 0.01), color, { at: [x, 0.066, z], turn: [Math.PI / 2, 0, 0] });

export const cassette = {
  id: 'cassette',
  name: 'Cassette « Été 1994 »',
  icon: '📼',
  description: 'Face A : des slows. Face B : quelqu’un qui parle par-dessus.',
  reward: 40,
  // Un peu plus grande que nature, pour se voir dans l'herbe.
  build: () => assemble([
    part(box(0.2, 0.126, 0.024), 0x2b2f36),
    part(box(0.176, 0.078, 0.002), 0xf0e4c4, { at: [0, 0.012, 0.0125] }),
    part(box(0.176, 0.016, 0.002), 0xd8402f, { at: [0, 0.036, 0.0135] }),
    part(box(0.176, 0.01, 0.002), 0xe99a26, { at: [0, 0.022, 0.0135] }),
    part(box(0.104, 0.03, 0.002), BLACK, { at: [0, 0, 0.0145] }),
    ...[-1, 1].map((side) => reel(side * 0.04, 0xffffff, 0.012, 0.011)).map((geometry) => geometry.translate(0, -0.066, 0)),
    part(box(0.12, 0.026, 0.03), 0x3a3f48, { at: [0, -0.05, 0] }),
  ], [-Math.PI / 2 + 0.35, 0, 0]),
};
