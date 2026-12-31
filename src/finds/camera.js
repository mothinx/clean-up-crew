import { BLACK, STEEL, assemble, box, cylinder, part } from './parts.js';

const towardsZ = [Math.PI / 2, 0, 0];

export const camera = {
  id: 'appareil-photo',
  name: 'Appareil photo argentique',
  icon: '📷',
  description: 'Il reste une photo sur la pellicule. Personne n’ose.',
  reward: 60,
  build: () => assemble([
    part(box(0.22, 0.09, 0.06), 0x5a3524, { at: [0, 0.06, 0] }),
    part(box(0.222, 0.018, 0.062), STEEL, { at: [0, 0.009, 0] }),
    part(box(0.222, 0.03, 0.062), STEEL, { at: [0, 0.118, 0] }),
    part(box(0.07, 0.034, 0.056), STEEL, { at: [0, 0.148, 0] }),
    part(box(0.04, 0.018, 0.004), BLACK, { at: [0, 0.149, 0.029] }),
    part(cylinder(0.046, 0.046, 0.03), STEEL, { at: [0, 0.066, 0.042], turn: towardsZ }),
    part(cylinder(0.04, 0.042, 0.04), BLACK, { at: [0, 0.066, 0.07], turn: towardsZ }),
    part(cylinder(0.03, 0.03, 0.004), 0x4b6fa8, { at: [0, 0.066, 0.091], turn: towardsZ }),
    part(cylinder(0.018, 0.018, 0.014), STEEL, { at: [-0.08, 0.138, 0] }),
    part(cylinder(0.01, 0.01, 0.016), 0xc22f2a, { at: [0.075, 0.139, 0] }),
  ]),
};
