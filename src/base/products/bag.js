import * as THREE from 'three';
import { tube, turned } from '../../tools/parts.js';
import { Kit } from '../kit.js';

/** Grand sac de ramassage en toile, ouvert, avec ses poignées. */
function build(materials) {
  const kit = new Kit();
  const GREEN = 0x3f7a55;
  const body = turned([[0.005, 0], [0.005, 0.17], [0.03, 0.2], [0.2, 0.215], [0.4, 0.225], [0.52, 0.235], [0.535, 0.24], [0.54, 0.23], [0.5, 0.222], [0.12, 0.2], [0.1, 0]], 48);
  const { position } = body.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const angle = Math.atan2(z, x);
    const fold = 1 + (0.02 * Math.sin(angle * 5 + y * 7) + 0.014 * Math.sin(angle * 11 - y * 12)) * Math.min(1, y * 6);
    position.setXYZ(i, x * fold, y + 0.012 * Math.sin(angle * 3) * (y / 0.5), z * fold);
  }
  body.computeVertexNormals();
  kit.add('fabric', body, { color: GREEN, shade: (x, y, z) => (Math.hypot(x, z) < 0.19 && y > 0.02 ? 0.45 : 0.75 + 0.35 * Math.min(1, y * 2)) });
  for (const side of [-1, 1]) {
    kit.add('fabric', tube([[-0.09, 0.42, side * 0.23], [-0.085, 0.58, side * 0.235], [0, 0.68, side * 0.2], [0.085, 0.58, side * 0.235], [0.09, 0.42, side * 0.23]], 0.012, 24, 6), { color: 0x1f2326 });
  }
  kit.add('fabric', new THREE.TorusGeometry(0.234, 0.009, 6, 48), { at: [0, 0.53, 0], turn: [Math.PI / 2, 0, 0], color: 0x1f2326 });
  return kit.build(materials);
}

export const bag = { build, widen: 0.16, grow: 0.16 };
