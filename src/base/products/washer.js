import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { YELLOW, tube, turned } from '../../tools/parts.js';
import { Kit } from '../kit.js';

/** Nettoyeur haute pression : la machine à roulettes et sa lance. */
function build(materials) {
  const kit = new Kit();
  const soft = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r);
  const BLACK = 0x24272b;
  kit.add('plastic', soft(0.34, 0.4, 0.3, 0.06), { at: [0, 0.36, 0], color: YELLOW });
  kit.add('rubber', soft(0.37, 0.12, 0.34, 0.04), { at: [0, 0.14, 0], color: BLACK });
  kit.add('rubber', soft(0.24, 0.17, 0.02, 0.01), { at: [0, 0.42, 0.147], color: BLACK });
  for (let i = 0; i < 5; i++) kit.add('plastic', soft(0.19, 0.012, 0.012, 0.004), { at: [0, 0.36 + i * 0.03, 0.16], color: 0x4a4f54 });
  for (const side of [-1, 1]) {
    kit.add('rubber', turned([[-0.028, 0], [-0.028, 0.1], [-0.018, 0.112], [0.018, 0.112], [0.028, 0.1], [0.028, 0]], 24), {
      at: [side * 0.205, 0.112, -0.05], turn: [0, 0, Math.PI / 2], color: BLACK,
    });
    kit.add('metal', new THREE.CylinderGeometry(0.045, 0.045, 0.062, 16), { at: [side * 0.205, 0.112, -0.05], turn: [0, 0, Math.PI / 2], color: 0xb9bec1 });
  }
  kit.add('metal', tube([[-0.13, 0.45, -0.15], [-0.13, 0.86, -0.17], [-0.1, 0.92, -0.17], [0.1, 0.92, -0.17], [0.13, 0.86, -0.17], [0.13, 0.45, -0.15]], 0.012, 40, 8), { color: 0xaab0b4 });
  // Flexible enroulé, manomètre.
  for (let i = 0; i < 4; i++) {
    kit.add('rubber', new THREE.TorusGeometry(0.13 - (i % 2) * 0.012, 0.013, 8, 28), { at: [0, 0.72, -0.13 + i * 0.024], color: 0x1c1f22 });
  }
  kit.add('metal', new THREE.CylinderGeometry(0.035, 0.035, 0.02, 20), { at: [0.09, 0.565, 0.08], turn: [0.5, 0, 0], color: 0xe8eaea });
  // Lance accrochée sur le côté, buse en haut, et son flexible.
  kit.add('metal', turned([[0.42, 0.009], [0.98, 0.009]], 12), { at: [0.2, 0, 0.05], color: 0xc3c8cc });
  kit.add('rubber', turned([[0.3, 0.012], [0.31, 0.022], [0.55, 0.02], [0.56, 0.01]], 16), { at: [0.2, 0, 0.05], color: BLACK });
  kit.add('plastic', turned([[0.96, 0.01], [0.965, 0.018], [1.03, 0.02], [1.04, 0.008]], 16), { at: [0.2, 0, 0.05], color: YELLOW });
  kit.add('rubber', soft(0.035, 0.16, 0.045, 0.012), { at: [0.2, 0.31, 0.1], turn: [0.9, 0, 0], color: BLACK });
  kit.add('rubber', tube([[0.2, 0.3, 0.05], [0.22, 0.2, 0.1], [0.2, 0.13, 0.2], [0.08, 0.16, 0.21], [0.05, 0.24, 0.16]], 0.011, 30, 8), { color: BLACK });
  return kit.build(materials);
}

export const washer = { build, widen: 0.17, grow: 0.17 };
