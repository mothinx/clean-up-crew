import * as THREE from 'three';
import { YELLOW, buildHandle, merged, rod, scaleUv, tint, tube, turned } from './parts.js';

function build(materials, random) {
  const root = 0.085;
  const group = new THREE.Group();
  group.add(merged(materials.plastic, [
    tint(turned([[root - 0.03, 0], [root - 0.03, 0.05], [root - 0.022, 0.062], [root + 0.006, 0.062], [root + 0.02, 0.05], [root + 0.04, 0.024], [root + 0.05, 0]], 28), 0x2766a0),
  ]));

  // Franges de coton : elles sortent du plateau, tombent, puis s'étalent en ondulant.
  const strands = [];
  const count = 84;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 * 3 + random() * 0.12;
    const layer = i % 3;
    const reach = 0.17 + layer * 0.035 + random() * 0.05;
    const bend = (random() - 0.5) * 0.7;
    const height = 0.012 + (2 - layer) * 0.011;
    const at = (radius, y, turn) => [Math.cos(angle + turn) * radius, y - root, Math.sin(angle + turn) * radius];
    const strand = tube([
      at(0.03, root - 0.012, 0), at(0.066, root - 0.012, 0), at(0.1, height + 0.022, bend * 0.2),
      at(reach * 0.75, height, bend * 0.5), at(reach, height * 0.9, bend),
    ], 0.0082, 9, 6);
    const tone = 0.8 + random() * 0.25;
    tint(scaleUv(strand, 5, 1), 0xe9e4d6, (x, _y, z) => {
      const tip = Math.max(0, (Math.hypot(x, z) - 0.09) / 0.17);
      return tone * (1 - Math.min(0.55, tip * 0.5));
    });
    strands.push(strand);
  }
  const fibers = merged(materials.cotton, strands);
  group.add(fibers);

  const joint = root + 0.045;
  const handle = buildHandle(joint, [
    merged(materials.plastic, [
      tint(turned([[-0.02, 0.012], [-0.012, 0.024], [0.012, 0.026], [0.03, 0.021], [0.13, 0.0185], [0.135, 0.0135]]), 0x2766a0),
      tint(turned([[0.075, 0.0202], [0.078, 0.0225], [0.092, 0.0225], [0.095, 0.0198]]), YELLOW),
      // Aluminium peint
      tint(rod(0.12, 0.0128, 12), 0xaeb4b8),
    ]),
  ]);
  group.add(handle);
  return { group, handle, fibers, root };
}

export const mop = {
  id: 'mop',
  name: 'Serpillière',
  short: 'Serpillière',
  reach: 3.4,
  radius: 0.45,
  rate: 1100,
  slowRate: 170,
  particles: { drops: 40 },
  sound: { url: new URL('../sounds/mop.mp3', import.meta.url), level: 0.7 },
  build,
  droop: true, // En l'air, les franges pendent au lieu de s'étaler.
  strokeSpeed: 6,
  // Un huit couché.
  stroke(head, phase, lean) {
    head.translateX(Math.sin(phase) * 0.2);
    head.translateZ(Math.sin(phase * 2) * 0.07);
    lean.set(-Math.cos(phase) * 0.9, -Math.cos(phase * 2) * 0.4);
  },
};
