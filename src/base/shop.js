import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { box } from '../houses.js';
import { tube, turned } from '../tools/parts.js';
import { Kit, label } from './kit.js';
import { COUNTER, SECTION, SECTIONS, SHOP } from './plan.js';
import { SHOP_SIGN, createShopSign } from './signs.js';

// Le magasin d'équipement : bâtiment, intérieur et meubles des rayons, sans la marchandise.
const GREEN = 0x1f3d37;
const CREAM = 0xf1ebdc;
const DARK = 0x23282b;
const OAK = 0xd0a878;
const STEEL = 0xaeb4b7;

/** Emplacements d'un rayon, dans son repère : un par niveau. */
export const SHELF = { height: 0.28, z: 0.34, spots: [-0.82, 0, 0.82] };

export function sectionMatrix({ x, z, angle }) {
  return new THREE.Matrix4().makeRotationY(angle).setPosition(x, SHOP.floor, z);
}

function addBuilding(kit) {
  const { x, front, width, depth, height, ceiling, wall, floor, door } = SHOP;
  const back = front - depth;
  const middle = front - depth / 2;
  const panel = (width - door.width) / 2;

  // Parvis et sol.
  kit.add('tile', box(width - 0.1, 0.1, depth - 0.1), { at: [x, floor - 0.05, middle] });
  kit.add('rubber', box(1.5, 0.012, 0.8), { at: [x, floor + 0.006, front - 0.75], color: 0x2c3033 });

  // Murs : brique dehors, enduit clair dedans.
  for (const side of [-1, 1]) {
    kit.add('brick', box(wall - 0.04, height, depth), { at: [x + side * (width / 2 - (wall - 0.04) / 2), height / 2, middle] });
    kit.add('plaster', box(0.04, ceiling, depth - wall), { at: [x + side * (width / 2 - wall + 0.02), ceiling / 2, middle], color: CREAM });
  }
  kit.add('brick', box(width - 0.3, height, wall - 0.04), { at: [x, height / 2, back + (wall - 0.04) / 2] });
  kit.add('plaster', box(width - wall * 2, ceiling, 0.04), { at: [x, ceiling / 2, back + wall - 0.02], color: CREAM });
  kit.add('matte', box(width - wall * 2, 0.05, depth - wall), { at: [x, ceiling + 0.025, middle], color: 0xffffff });
  for (const side of [-1, 1]) kit.add('paint', box(0.02, 0.12, depth - 0.5), { at: [x + side * (width / 2 - wall - 0.01), floor + 0.06, middle], color: GREEN });
  // Toit plat et couvertine.
  kit.add('stone', box(width - 0.1, 0.1, depth - 0.1), { at: [x, height - 0.35, middle], color: 0x8d8d88 });
  for (const side of [-1, 1]) kit.add('stone', box(0.32, 0.08, depth + 0.1), { at: [x + side * (width / 2 - 0.1), height + 0.04, middle] });
  for (const z of [front - 0.1, back + 0.1]) kit.add('stone', box(width - 0.1, 0.08, 0.34), { at: [x, height + 0.04, z] });

  // Devanture en bois peint.
  const wood = (w, h, d, px, y, z = front - 0.06, color = GREEN) => kit.add('paint', box(w, h, d), { at: [x + px, y, z], color });
  kit.add('brick', box(width - 0.32, height - 3.35, 0.16), { at: [x, (height + 3.35) / 2, front - 0.1] });
  wood(width, 0.88, 0.2, 0, 2.92);
  wood(width + 0.1, 0.08, 0.34, 0, 3.38, front + 0.02);
  wood(width + 0.04, 0.06, 0.26, 0, 2.5, front - 0.02);
  for (const side of [-1, 1]) {
    const centre = side * (door.width / 2 + panel / 2);
    wood(panel, 0.5, 0.16, centre, 0.33);
    wood(panel + 0.02, 0.05, 0.26, centre, 0.6, front - 0.03);
    wood(0.24, 2.5, 0.22, side * (width / 2 - 0.12), 1.25);
    wood(0.1, 2.45, 0.18, side * (door.width / 2 + 0.05), 1.23);
    wood(0.06, 1.9, 0.12, centre, 1.55);
    wood(panel, 0.05, 0.1, centre, 2.12);
    // Moulures du soubassement.
    for (const offset of [-panel / 4, panel / 4]) {
      for (const e of [-1, 1]) {
        wood(panel / 2 - 0.3, 0.02, 0.02, centre + offset, 0.34 + e * 0.14, front + 0.03);
        wood(0.02, 0.3, 0.02, centre + offset + e * (panel / 4 - 0.16), 0.34, front + 0.03);
      }
    }
    kit.add('clear', new THREE.PlaneGeometry(panel - 0.2, 1.9), { at: [x + centre, 1.55, front - 0.07] });
    // Porte automatique, ouverte derrière la vitrine.
    kit.add('clear', new THREE.PlaneGeometry(0.8, 2.1), { at: [x + side * (door.width / 2 + 0.45), 1.2, front - 0.2] });
    for (const e of [-1, 1]) kit.add('metal', box(0.035, 2.2, 0.03), { at: [x + side * (door.width / 2 + 0.45) + e * 0.4, 1.2, front - 0.2], color: STEEL });
    // Appliques col de cygne au-dessus de l'enseigne.
    for (const px of [1.1, 3]) {
      const at = [x + side * px, 3.55, front];
      kit.add('metal', tube([[0, 0, -0.03], [0, 0.16, 0.12], [0, 0.18, 0.34], [0, 0.06, 0.44]], 0.013, 16, 8), { at, color: DARK });
      kit.add('metal', turned([[0, 0.1], [0.03, 0.085], [0.09, 0.03], [0.1, 0]], 20), { at: [at[0], 3.53, front + 0.44], color: DARK });
      kit.add('light', new THREE.SphereGeometry(0.035, 12, 8), { at: [at[0], 3.545, front + 0.44] });
    }
  }
  kit.add('metal', box(door.width, 0.08, 0.14), { at: [x, door.height + 0.08, front - 0.16], color: STEEL });
  kit.add('metal', box(door.width, 0.01, 0.2), { at: [x, floor + 0.006, front - 0.1], color: STEEL });
  kit.add('sign', label(width - 0.3, 0.66, { x: 0, y: 0, ...SHOP_SIGN }, SHOP_SIGN), { at: [x, 2.94, front + 0.045] });

  // Dalles lumineuses au plafond.
  for (const px of [-2.2, 0, 2.2]) {
    for (const z of [front - 2, front - 4.6]) {
      kit.add('paint', box(1.24, 0.04, 0.34), { at: [x + px, ceiling - 0.02, z], color: 0xdfe2e2 });
      kit.add('light', box(1.16, 0.01, 0.26), { at: [x + px, ceiling - 0.045, z] });
    }
  }
}

function addSectionUnit(kit, section) {
  const parent = sectionMatrix(section);
  const { width, depth, height } = SECTION;
  const put = (material, geometry, at, color, turn) => kit.add(material, geometry, { at, color, turn, parent });
  put('paint', box(width - 0.08, height - 0.1, 0.04), [0, height / 2, 0.02], 0xe7e3d8);
  // Fond rainuré.
  for (let y = 0.45; y < 2.2; y += 0.14) put('metal', box(width - 0.1, 0.018, 0.008), [0, y, 0.043], 0x9da3a6);
  for (const side of [-1, 1]) put('wood', box(0.05, height, depth), [side * (width / 2 - 0.025), height / 2, depth / 2], OAK);
  put('wood', box(width - 0.1, 0.05, depth - 0.02), [0, SHELF.height - 0.025, depth / 2], OAK);
  put('paint', box(width - 0.1, SHELF.height - 0.05, 0.03), [0, (SHELF.height - 0.05) / 2, depth - 0.05], GREEN);
  put('paint', box(width, 0.46, 0.14), [0, height - 0.23, depth - 0.12], GREEN);
  put('light', box(width - 0.3, 0.015, 0.05), [0, height - 0.475, depth - 0.14]);
}

function addCounter(kit) {
  const { x, z, width, depth, height } = COUNTER;
  const { floor } = SHOP;
  kit.add('paint', box(width - 0.06, height - 0.04, depth - 0.06), { at: [x, floor + (height - 0.04) / 2, z], color: GREEN });
  kit.add('wood', new RoundedBoxGeometry(width, 0.05, depth, 2, 0.015), { at: [x, floor + height, z], color: OAK });
  for (const offset of [-0.55, 0, 0.55]) kit.add('paint', box(0.02, 0.7, 0.46), { at: [x - width / 2 + 0.025, floor + 0.5, z + offset], color: 0x2a4c45 });
  // Caisse : écran incliné, socle, lecteur de carte.
  const top = floor + height + 0.025;
  kit.add('matte', new RoundedBoxGeometry(0.24, 0.04, 0.26, 2, 0.012), { at: [x + 0.05, top + 0.02, z - 0.25], color: DARK });
  kit.add('matte', box(0.04, 0.2, 0.05), { at: [x + 0.08, top + 0.12, z - 0.25], color: DARK });
  kit.add('matte', new RoundedBoxGeometry(0.025, 0.24, 0.36, 2, 0.01), { at: [x + 0.06, top + 0.27, z - 0.25], turn: [0, 0, 0.25], color: DARK });
  kit.add('matte', box(0.004, 0.2, 0.32), { at: [x + 0.075, top + 0.275, z - 0.25], turn: [0, 0, 0.25], color: 0x7fb6c9 });
  kit.add('matte', new RoundedBoxGeometry(0.16, 0.03, 0.09, 2, 0.01), { at: [x - 0.12, top + 0.02, z + 0.12], turn: [0, 0.3, 0.12], color: 0x3a4248 });
  // Flacons de savon sur le comptoir.
  [0xd9a441, 0x4f8fb3, 0x6aa36f].forEach((color, i) => {
    const at = [x - 0.02 + (i % 2) * 0.08, top, z + 0.42 + i * 0.11];
    kit.add('plastic', turned([[0, 0], [0, 0.036], [0.15, 0.038], [0.18, 0.016], [0.2, 0.014], [0.2, 0]], 18), { at, color });
    kit.add('rubber', turned([[0.2, 0.017], [0.225, 0.017], [0.23, 0.006], [0.25, 0.006], [0.25, 0]], 12), { at, color: 0xf0f0ec });
  });
}

/** Cartons et seaux dans les coins libres de l'entrée. */
function addStock(kit, sections) {
  const { floor, front } = SHOP;
  if (sections > 4) return; // Le cinquième rayon prend cette place.
  const carton = (w, h, d, x, y, z, turn) => {
    const parent = new THREE.Matrix4().makeRotationY(turn).setPosition(x, floor + y, z);
    kit.add('matte', new RoundedBoxGeometry(w, h, d, 2, 0.006), { at: [0, h / 2, 0], color: 0xb48b5d, parent });
    kit.add('matte', box(0.05, 0.004, d - 0.01), { at: [0, h, 0], color: 0xd8c79f, parent });
    kit.add('matte', box(0.05, 0.1, 0.004), { at: [0, h - 0.05, d / 2 + 0.001], color: 0xd8c79f, parent });
  };
  const z = front - 1.5;
  carton(0.6, 0.45, 0.5, -3.55, 0, z, 0.05);
  carton(0.6, 0.45, 0.5, -3.52, 0, z - 0.62, -0.06);
  carton(0.5, 0.36, 0.42, -3.6, 0.45, z - 0.2, 0.2);
  [[0x2766a0, 0], [0xb03226, 0.09], [0xf0b014, 0.18]].forEach(([color, y]) => {
    kit.add('plastic', turned([[0, 0], [0, 0.11], [0.26, 0.15], [0.265, 0.16], [0.275, 0.16], [0.275, 0.145], [0.02, 0.105], [0.02, 0]], 28), { at: [-3.6, floor + y, z + 0.62], color });
  });
}

/** `sections` : nombre de rayons à installer. */
export function createShop(materials, sections) {
  const kit = new Kit();
  addBuilding(kit);
  SECTIONS.slice(0, sections).forEach((section) => addSectionUnit(kit, section));
  addCounter(kit);
  addStock(kit, sections);
  return kit.build({ ...materials, sign: new THREE.MeshStandardMaterial({ map: createShopSign(), roughness: 0.6 }) });
}
