import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { STEEL, buildHandle, merged, rod, scaleUv, tint, turned } from './parts.js';

function build(materials, random) {
  const root = 0.115;
  const group = new THREE.Group();
  group.add(merged(materials.wood, [
    tint(new RoundedBoxGeometry(0.5, 0.042, 0.085, 4, 0.014).translate(0, root + 0.021, 0), 0xb03226),
  ]));

  // Chaque touffe s'évase et penche un peu vers l'extérieur ; la pointe est salie.
  const tufts = [];
  for (let row = 0; row < 6; row++) {
    for (let column = 0; column < 34; column++) {
      const x = (column / 33 - 0.5) * 0.47 + (row % 2 ? 0.003 : -0.003);
      const z = (row / 5 - 0.5) * 0.066;
      const length = root * (0.94 + random() * 0.08);
      const tuft = scaleUv(new THREE.CylinderGeometry(0.0045, 0.0085, length, 6, 3).translate(0, -length / 2, 0), 1, 2);
      tuft.rotateX(-z * 5 + (random() - 0.5) * 0.1).rotateZ(x * 0.35 + (random() - 0.5) * 0.12);
      const tone = 0.75 + random() * 0.4;
      tint(tuft, 0xcfa45a, (_x, y) => tone * (y > -0.02 ? 0.55 : y < -root * 0.8 ? 0.72 : 1));
      tufts.push(tuft.translate(x, 0, z));
    }
  }
  const fibers = merged(materials.bristles, tufts);
  group.add(fibers);

  const joint = root + 0.045;
  const handle = buildHandle(joint, [
    merged(materials.wood, [tint(rod(0.09, 0.0145, 5), 0xc58f52)]),
    merged(materials.metal, [
      tint(turned([[-0.012, 0.03], [0.004, 0.03], [0.02, 0.0205], [0.12, 0.0175], [0.122, 0.0145]]), STEEL),
      tint(new THREE.SphereGeometry(0.006, 8, 6).translate(0, 0.075, 0.018), 0x8a8f93),
    ]),
  ]);
  group.add(handle);
  return { group, handle, fibers, root };
}

export const broom = {
  id: 'broom',
  name: 'Balai',
  short: 'Balai',
  reach: 3.4,
  radius: 0.5,
  rate: 1100,
  slowRate: 170,
  particles: { grit: 45, dust: 20 },
  sound: { url: new URL('../sounds/broom.mp3', import.meta.url), level: 0.7 },
  build,
  strokeSpeed: 8.5,
  // On tire vers soi, puis on relève la tête pour repartir.
  stroke(head, phase, lean) {
    const speed = Math.cos(phase);
    const lift = Math.max(0, -speed);
    head.translateX(Math.sin(phase * 0.31) * 0.07);
    head.translateZ(0.05 + Math.sin(phase) * 0.15);
    head.translateY(lift * 0.05);
    lean.set(0, speed > 0 ? -speed * 0.45 : lift * 0.2);
  },
};
