import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { STEEL, YELLOW, merged, profile, tint, scaleUv, tube, turned, turnedForward } from './parts.js';
import { paint } from './textures.js';

const BLACK = 0x24272b;
const BRASS = 0xc79a4b;

/** Étiquette collée sur le flanc du nettoyeur haute pression. */
const createLabelTexture = () => paint(256, 96, (ctx) => {
  ctx.fillStyle = '#20242a';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#f2b81f';
  ctx.fillRect(0, 68, 256, 6);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4f4f0';
  ctx.font = '900 34px "Arial Black", Arial, sans-serif';
  ctx.fillText('CLEAN UP', 128, 48, 236);
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText('150 BAR', 128, 91);
});

// Construit le long de -Z : la buse est devant, la crosse derrière.
function build(materials) {
  const group = new THREE.Group();
  const shell = profile([
    [-0.125, 0.02], [-0.08, 0.05], [0.04, 0.052], [0.17, 0.036], [0.215, 0.018],
    [0.21, -0.018], [0.13, -0.034], [0.02, -0.038], [-0.07, -0.04], [-0.12, -0.02],
  ], 0.066, 0.018);
  const grip = profile([
    [-0.1, -0.01], [-0.02, -0.01], [-0.032, -0.07], [-0.052, -0.13], [-0.066, -0.2],
    [-0.125, -0.196], [-0.122, -0.13], [-0.112, -0.07],
  ], 0.048, 0.014);
  group.add(merged(materials.plastic, [
    tint(scaleUv(shell, 5, 5), YELLOW),
    // Bague de réglage de la buse
    tint(turnedForward([[1.0, 0.0215], [1.004, 0.024], [1.028, 0.024], [1.032, 0.0215]]), YELLOW),
  ]));

  const rubber = [
    scaleUv(grip, 6, 6),
    // Dessus antidérapant
    new RoundedBoxGeometry(0.036, 0.014, 0.15, 3, 0.006).translate(0, 0.051, 0),
    // Pontet et gâchette
    tube([[0, -0.035, -0.12], [0, -0.085, -0.115], [0, -0.135, -0.06], [0, -0.165, 0.035]], 0.007, 20, 8),
    new RoundedBoxGeometry(0.018, 0.075, 0.018, 3, 0.007).rotateX(-0.3).translate(0, -0.072, -0.02),
    // Collier, manchon isolant de la lance et porte-buse
    turnedForward([[0.195, 0.027], [0.2, 0.031], [0.24, 0.031], [0.25, 0.024], [0.25, 0.012]]),
    turnedForward([[0.285, 0.012], [0.29, 0.019], [0.5, 0.017], [0.51, 0.012]]),
    turnedForward([[0.93, 0.011], [0.95, 0.02], [1.05, 0.022], [1.075, 0.017], [1.075, 0.006], [1.06, 0]]),
    // Flexible, qui repart vers la machine hors de l'écran
    tube([[0, -0.185, 0.095], [0, -0.26, 0.115], [0.04, -0.42, 0.16], [0.2, -0.62, 0.24], [0.5, -0.8, 0.3]], 0.0135, 36, 10),
  ];
  for (let i = 0; i < 7; i++) rubber.push(new RoundedBoxGeometry(0.038, 0.004, 0.007, 1, 0.0015).translate(0, 0.059, -0.054 + i * 0.018));
  for (let i = 0; i < 8; i++) {
    rubber.push(turnedForward([[0, 0.017], [0.003, 0.0208], [0.009, 0.0208], [0.012, 0.017]], 16).translate(0, 0, -0.305 - i * 0.024));
  }
  group.add(merged(materials.rubber, rubber.map((g) => tint(g, BLACK))));

  const metal = [
    tint(turnedForward([[0.24, 0.011], [0.95, 0.011]], 16), STEEL),
    tint(turnedForward([[0.245, 0.013], [0.247, 0.022], [0.262, 0.022], [0.265, 0.017], [0.285, 0.017], [0.288, 0.011]], 6), BRASS),
    tint(turnedForward([[1.066, 0.0095], [1.082, 0.0085], [1.082, 0.003]], 12), BRASS),
    // Raccord du flexible, sous la poignée
    tint(turned([[-0.225, 0.0145], [-0.222, 0.018], [-0.2, 0.018], [-0.198, 0.013]], 6).rotateX(-0.1).translate(0, 0, 0.076), BRASS),
  ];
  for (const [y, z] of [[0.02, 0.085], [-0.02, 0.06], [0.012, -0.165]]) {
    for (const side of [-1, 1]) {
      metal.push(tint(turned([[0, 0.0055], [0.0015, 0.005], [0.0015, 0]], 10).rotateZ((-side * Math.PI) / 2).translate(side * 0.0325, y, z), 0x5a5f64));
    }
  }
  group.add(merged(materials.metal, metal));

  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.13, 0.049).rotateY(-Math.PI / 2).translate(-0.0335, 0.004, -0.05),
    new THREE.MeshStandardMaterial({ map: createLabelTexture(), roughness: 0.45 }),
  );
  group.add(label);

  const nozzle = new THREE.Object3D();
  nozzle.position.set(0, 0, -1.085);
  group.add(nozzle);
  return { group, nozzle };
}

export const washer = {
  id: 'washer',
  name: 'Nettoyeur haute pression',
  short: 'Haute pression',
  reach: 9,
  radius: 0.34,
  rate: 1500,
  slowRate: 230,
  particles: { spray: 170, mist: 30 },
  sound: { url: new URL('../sounds/washer.mp3', import.meta.url), level: 0.5, inAir: true },
  build,
};
