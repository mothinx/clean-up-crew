import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tube, turned } from '../tools/parts.js';
import { Kit, sheet } from './kit.js';
import { DOORWAY, HALF, LENGTH, TALL, WHEELS, paintEnds, paintSides } from './vanPaint.js';

// Le van de l'équipe. Origine au sol, au milieu. L'avant est vers -X, la porte latérale vers -Z.
const BOTTOM = 0.3;
export const FLOOR = 0.62;
/** Z de la cloison de rangement, face à la porte latérale. */
export const PARTITION = 0.34;
/** Paroi derrière la cabine, à cette distance de l'avant. */
const CAB_WALL = { at: 2.62, thickness: 0.03 };
const CORNER = 7; // Segments de l'arrondi entre le flanc et le toit
const ROOF = 10;

const DARK = 0x1b1e21;
const GREY = 0xb9bec0;

const mix = (a, b, t) => a + (b - a) * t;

/** Courbe douce passant près de ces points [d, valeur]. */
function curve(points) {
  const linear = (d) => {
    if (d <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) {
      const [d1, v1] = points[i];
      const [d0, v0] = points[i - 1];
      if (d <= d1) return mix(v0, v1, (d - d0) / (d1 - d0));
    }
    return points.at(-1)[1];
  };
  return (d) => (linear(d - 0.05) + linear(d - 0.02) + linear(d + 0.02) + linear(d + 0.05)) / 4;
}

const topAt = curve([[0, 0.98], [0.1, 1.04], [0.45, 1.16], [0.88, 1.28], [1.72, 2.16], [1.95, 2.32], [2.4, 2.42], [5.7, 2.42], [5.9, 2.37]]);
const widthAt = curve([[0, 0.8], [0.12, 0.9], [0.35, 0.965], [0.8, 1], [5.7, 1], [5.9, 0.965]]);
const radiusAt = curve([[0, 0.08], [0.8, 0.12], [1.8, 0.2], [2.4, 0.14], [5.9, 0.14]]);

/** Section du van à la distance `d` de l'avant : flanc légèrement penché, arrondi, toit bombé. */
function section(d) {
  const width = widthAt(d);
  const radius = radiusAt(d);
  const lean = (y) => 0.07 * Math.max(0, (y - 1.1) / 1.3);
  const roof = (s) => topAt(d - 0.14 * s * s) + 0.025 * (1 - s * s);
  const edge = 1 - radius / width;
  const shoulder = roof(edge) - radius;
  const inner = width - lean(shoulder) - radius;
  return {
    side: (t) => {
      const y = mix(BOTTOM, shoulder, t);
      return [y, width - lean(y)];
    },
    /** `j` de 0 (flanc +Z) à CORNER * 2 + ROOF (flanc -Z). */
    top: (j) => {
      const last = CORNER * 2 + ROOF;
      const sign = j * 2 <= last ? 1 : -1;
      const k = Math.min(j, last - j);
      if (k <= CORNER) {
        const angle = (k / CORNER) * (Math.PI / 2);
        return [shoulder + Math.sin(angle) * radius, sign * (inner + Math.cos(angle) * radius)];
      }
      const s = 1 - (j - CORNER) / (ROOF / 2);
      return [roof(s * edge), s * inner];
    },
  };
}

function buildShell() {
  const columns = 72;
  const at = (i) => (i / columns) * LENGTH;
  const sections = Array.from({ length: columns + 1 }, (_, i) => section(at(i)));
  const flank = (sign) => sheet(columns, 16, (i, j) => {
    const d = at(i);
    const [y, z] = sections[i].side(j / 16);
    const v = y / TALL / 2;
    return [d - LENGTH / 2, y, sign * z, sign < 0 ? 1 - d / LENGTH : d / LENGTH, sign < 0 ? v + 0.5 : v];
  }, sign < 0);
  const around = CORNER * 2 + ROOF;
  const top = sheet(columns, around, (i, j) => {
    const [y, z] = sections[i].top(j);
    return [at(i) - LENGTH / 2, y, z, at(i) / LENGTH, 1 - (z / HALF + 1) / 4];
  });
  // Faces avant et arrière, bombées, raccordées à la première et à la dernière section.
  const face = (index, sign) => sheet(around, 16, (j, k) => {
    const [high, z] = sections[index].top(j);
    const y = mix(BOTTOM, high, k / 16);
    const s = z / HALF;
    const bulge = (sign < 0 ? 0.09 : 0.02) * (1 - s ** 4) * Math.sin(Math.PI * Math.min(1, 0.12 + (k / 16) * 0.88));
    // Vu de face, l'axe Z va vers la droite à l'avant et vers la gauche à l'arrière.
    const u = (sign < 0 ? s : -s) / 4 + 0.25;
    return [at(index) - LENGTH / 2 + sign * bulge, y, z, sign < 0 ? u : u + 0.5, y / TALL / 2];
  }, sign < 0);
  return { flanks: [flank(1), flank(-1)], ends: [top, face(0, -1), face(columns, 1)] };
}

const box = (...size) => new THREE.BoxGeometry(...size);
const soft = (width, height, depth, radius = 0.02) => new RoundedBoxGeometry(width, height, depth, 3, radius);
/** Position X d'un point à la distance `d` de l'avant. */
const along = (d) => d - LENGTH / 2;
/** Côté cabine, X où commence la place libre pour le matériel. */
export const GEAR_START = along(CAB_WALL.at + CAB_WALL.thickness / 2);

function addWheel(kit, d, sign) {
  const place = { at: [along(d), WHEELS.radius, sign * 0.86], turn: [(sign * Math.PI) / 2, 0, 0] };
  const { radius } = WHEELS;
  const tyre = [[-0.11, 0.2], [-0.115, 0.26], [-0.1, radius - 0.02], [-0.075, radius], [0.075, radius], [0.1, radius - 0.02], [0.115, 0.26], [0.11, 0.21], [0.07, 0.2]];
  kit.add('matte', turned(tyre, 36), { ...place, color: 0x1a1b1c });
  kit.add('metal', turned([[0.06, 0.205], [0.1, 0.205], [0.085, 0.185], [0.045, 0.165], [0.06, 0.09], [0.085, 0.07], [0.09, 0]], 32), { ...place, color: 0x9aa0a3 });
  for (let n = 0; n < 8; n++) {
    const angle = (n / 8) * Math.PI * 2;
    kit.add('matte', new THREE.CylinderGeometry(0.02, 0.02, 0.012, 10), {
      at: [along(d) + Math.cos(angle) * 0.128, radius + Math.sin(angle) * 0.128, sign * 0.915], turn: [Math.PI / 2, 0, 0], color: 0x0c0d0e,
    });
  }
  // Passage de roue, sombre.
  kit.add('matte', new THREE.CylinderGeometry(WHEELS.arch + 0.01, WHEELS.arch + 0.01, 0.36, 24, 1, true, -Math.PI / 2, Math.PI), {
    at: [along(d), radius, sign * 0.81], turn: [-Math.PI / 2, 0, 0], color: 0x121415,
  });
}

function addInterior(kit) {
  const start = CAB_WALL.at;
  const end = LENGTH - 0.08;
  const [length, middle] = [end - start, along((start + end) / 2)];
  kit.add('matte', box(length, 0.05, 1.86), { at: [middle, FLOOR - 0.025, 0], color: 0x3a3f42 });
  // Stries du plancher antidérapant.
  for (let z = -0.84; z < 0.9; z += 0.12) kit.add('matte', box(length, 0.006, 0.03), { at: [middle, FLOOR + 0.002, z], color: 0x4b5154 });
  kit.add('paint', box(length, 1.62, 0.02), { at: [middle, FLOOR + 0.81, PARTITION], color: 0xdfe2df });
  for (let d = 2.9; d < end; d += 0.72) kit.add('paint', box(0.02, 1.62, 0.012), { at: [along(d), FLOOR + 0.81, PARTITION - 0.012], color: 0xb4b9b8 });
  kit.add('paint', box(length, 0.02, 1.7), { at: [middle, 2.26, 0], color: 0xd6d9d9 });
  kit.add('paint', box(CAB_WALL.thickness, 1.64, 1.8), { at: [along(start), FLOOR + 0.82, 0], color: GREY });
  kit.add('paint', box(0.03, 1.64, 1.8), { at: [along(end), FLOOR + 0.82, 0], color: GREY });
  // Rails de fixation.
  for (const y of [1.12, 1.98]) kit.add('metal', box(length - 0.1, 0.045, 0.02), { at: [middle, y, PARTITION - 0.02], color: 0xa3a9ac });
  kit.add('light', box(1.5, 0.02, 0.09), { at: [along(3.55), 2.24, -0.3], color: 0xffffff });

  // Encadrement de la porte latérale.
  const { from, to, bottom, top } = DOORWAY;
  const wide = to - from;
  const jamb = (width, height, d, y) => kit.add('paint', box(width, height, 0.09), { at: [along(d), y, -0.88], color: GREY });
  jamb(0.09, top - bottom + 0.16, from - 0.035, (top + bottom) / 2);
  jamb(0.09, top - bottom + 0.16, to + 0.035, (top + bottom) / 2);
  jamb(wide + 0.16, 0.09, (from + to) / 2, top + 0.035);
  jamb(wide + 0.16, 0.08, (from + to) / 2, bottom - 0.045);
  kit.add('matte', box(wide - 0.1, 0.015, 0.1), { at: [along((from + to) / 2), bottom + 0.004, -0.93], color: 0x16181a });
}

/** Porte coulissante, ouverte vers l'arrière. Le tableau des contrats est posé dessus. */
export const SLID_DOOR = { x: along(DOORWAY.to + 0.83), y: 1.33, z: -1.105, width: 1.6, height: 1.44 };

function addDetails(kit) {
  // Châssis : ferme la vue sous la caisse et entre les roues.
  kit.add('matte', box(LENGTH - 0.3, 0.3, 1.3), { at: [0, 0.42, 0], color: 0x15171a });
  for (const [from, to] of [[0.1, 0.56], [1.44, 4.48], [5.36, 5.8]]) {
    kit.add('matte', box(to - from, 0.2, 1.8), { at: [along((from + to) / 2), 0.42, 0], color: 0x15171a });
  }
  kit.add('matte', soft(0.24, 0.24, 1.78, 0.05), { at: [along(LENGTH) - 0.02, 0.44, 0], color: 0x26292c });
  for (const sign of [-1, 1]) {
    addWheel(kit, WHEELS.front, sign);
    addWheel(kit, WHEELS.rear, sign);
    // Rétroviseur et poignée.
    kit.add('matte', soft(0.1, 0.3, 0.2, 0.04), { at: [along(1.36), 1.55, sign * 1.14], color: DARK });
    kit.add('matte', soft(0.07, 0.05, 0.16, 0.015), { at: [along(1.4), 1.46, sign * 1.02], color: DARK });
    kit.add('metal', box(0.005, 0.24, 0.15), { at: [along(1.412), 1.55, sign * 1.145], color: 0xc4d0d8 });
    kit.add('matte', soft(0.2, 0.04, 0.04, 0.015), { at: [along(2.38), 1.18, sign * 1.01], color: DARK });
  }
  // Porte ouverte.
  const { x, y, z, width, height } = SLID_DOOR;
  kit.add('paint', soft(width, height, 0.055, 0.025), { at: [x, y, z], color: 0xe9ebea });
  kit.add('matte', soft(width - 0.02, 0.1, 0.02, 0.008), { at: [x, 0.79, z - 0.03], color: 0x2a2d30 });
  kit.add('matte', soft(0.05, 0.2, 0.05, 0.015), { at: [x - width / 2 + 0.09, 1.2, z - 0.04], color: DARK });
  for (const height2 of [1.22, 1.96]) kit.add('metal', box(0.08, 0.05, 0.1), { at: [x - width / 2 + 0.12, height2, z + 0.06], color: 0x6f767a });
  // Galerie de toit et échelle.
  for (const d of [2.7, 3.9, 5.1]) {
    kit.add('metal', box(0.04, 0.035, 1.7), { at: [along(d), 2.55, 0], color: 0x565c60 });
    for (const sign of [-1, 1]) kit.add('metal', box(0.05, 0.16, 0.035), { at: [along(d), 2.47, sign * 0.82], color: 0x565c60 });
  }
  for (const rail of [0.2, 0.56]) kit.add('metal', box(2.9, 0.06, 0.03), { at: [along(3.9), 2.6, rail], color: 0xb4babd });
  for (let d = 2.6; d < 5.3; d += 0.28) kit.add('metal', box(0.03, 0.03, 0.36), { at: [along(d), 2.6, 0.38], color: 0xb4babd });
  // Antenne.
  kit.add('matte', tube([[0, 0, 0], [0.12, 0.14, 0], [0.26, 0.3, 0]], 0.006, 6, 5), { at: [along(2.15), 2.38, 0], color: DARK });
}

/** `materials` : matières de la base (voir materials.js). */
export function createVan(materials) {
  const { flanks, ends } = buildShell();
  // Un pixel transparent troue la tôle, ombre comprise.
  const paint = (maps) => new THREE.MeshStandardMaterial({ ...maps, alphaTest: 0.5, roughness: 1 });
  const kit = new Kit();
  for (const flank of flanks) kit.add('sides', flank);
  for (const end of ends) kit.add('ends', end);
  addInterior(kit);
  addDetails(kit);
  return kit.build({ ...materials, sides: paint(paintSides()), ends: paint(paintEnds()) });
}
