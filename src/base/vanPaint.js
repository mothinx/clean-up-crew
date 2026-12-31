import { drawTexture } from './kit.js';

// Carrosserie du van, dessinée en projection : les deux flancs dans une image, le dessus, l'avant et l'arrière
// dans une autre. `d` : distance depuis le pare-chocs avant, `y` : hauteur, en mètres.
// Un pixel transparent est un vrai trou dans la tôle : passages de roue et porte latérale.
export const LENGTH = 5.9;
export const TALL = 2.6; // Hauteur couverte par l'image des flancs
export const HALF = 1.05; // Demi-largeur couverte par l'image du dessus et des faces
export const WHEELS = { front: 1, rear: 4.92, radius: 0.35, arch: 0.42 };
export const DOORWAY = { from: 2.72, to: 4.38, bottom: 0.63, top: 2.04 };

/** Panneaux de la caisse, côté rue. Le nom de l'équipe tient dans leur largeur. */
const PANELS = [[2.76, 4.3], [4.36, 5.72]];

const WHITE = '#e9ebea';
const NAVY = '#1d2c39';
const YELLOW = '#f2b81f';
const PLASTIC = '#2a2d30';
const GLASS = '#11171c';
// Rugosité de chaque matière, en gris : foncé = brillant.
const ROUGH = { [WHITE]: '#4a4a4a', [NAVY]: '#4a4a4a', [YELLOW]: '#505050', [PLASTIC]: '#b0b0b0', [GLASS]: '#101010' };

const SIZE = 2048;

/** Deux images du même dessin : la couleur et la rugosité. */
function twin(draw) {
  const at = (size, tone, color) => drawTexture(size, size, (ctx) => {
    ctx.scale(size / SIZE, size / SIZE);
    draw(ctx, tone);
  }, { color });
  return { map: at(SIZE, (fill) => fill, true), roughnessMap: at(SIZE / 2, (fill) => ROUGH[fill] ?? '#606060', false) };
}

function rounded(ctx, x0, y0, x1, y1, radius) {
  ctx.beginPath();
  ctx.roundRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0), radius);
}

function polygon(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** Joint de porte : un trait sombre bordé d'un reflet. */
function seam(ctx, width = 0.011) {
  ctx.lineWidth = width * 2.4;
  ctx.strokeStyle = 'rgba(20,24,28,.18)';
  ctx.stroke();
  ctx.lineWidth = width;
  ctx.strokeStyle = 'rgba(12,15,18,.85)';
  ctx.stroke();
}

/**
 * Texte centré en `x`, `y`, en pixels de l'image. Il rétrécit s'il dépasse `width` : la police change d'un
 * ordinateur à l'autre, et Arial Black est bien plus large qu'Arial.
 */
function text(ctx, value, x, y, size, color, width) {
  const font = (pixels) => `italic 900 ${pixels}px "Arial Black", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = font(size);
  ctx.font = font(size * Math.min(1, width / ctx.measureText(value).width));
  ctx.fillText(value, x, y);
}

function grime(ctx, x, y, width, height, strength) {
  const dirt = ctx.createLinearGradient(0, y, 0, y + height);
  dirt.addColorStop(0, 'rgba(92,84,70,0)');
  dirt.addColorStop(1, `rgba(92,84,70,${strength})`);
  ctx.fillStyle = dirt;
  ctx.fillRect(x, y, width, height);
}

function side(ctx, tone, right) {
  const half = SIZE / 2;
  const [sx, sy] = [SIZE / LENGTH, half / TALL];
  // Flanc droit : l'avant est à droite de l'image, comme quand on le regarde.
  const px = (d) => (right ? LENGTH - d : d) * sx;
  const py = (y) => (TALL - y) * sy;
  ctx.save();
  ctx.translate(0, right ? 0 : half);
  ctx.beginPath();
  ctx.rect(0, 0, SIZE, half);
  ctx.clip();
  ctx.fillStyle = tone(WHITE);
  ctx.fillRect(0, 0, SIZE, half);

  ctx.save();
  // Repère en mètres : d vers l'arrière, y vers le haut.
  ctx.transform(right ? -sx : sx, 0, 0, -sy, right ? SIZE : 0, TALL * sy);
  // Bande de la marque : elle monte vers l'arrière.
  ctx.fillStyle = tone(NAVY);
  polygon(ctx, [[0, 0], [0, 0.72], [2.4, 0.86], [LENGTH, 1.5], [LENGTH, 0]]);
  ctx.fill();
  ctx.fillStyle = tone(YELLOW);
  polygon(ctx, [[0, 0.72], [2.4, 0.86], [LENGTH, 1.5], [LENGTH, 1.62], [2.4, 0.93], [0, 0.765]]);
  ctx.fill();
  // Bas de caisse et baguette en plastique.
  ctx.fillStyle = tone(PLASTIC);
  ctx.fillRect(0, 0, LENGTH, 0.46);
  ctx.fillRect(0, 0, 0.62, 0.6);
  for (const { from, to } of [{ from: 1.52, to: 2.62 }, { from: 5.45, to: LENGTH }]) {
    rounded(ctx, from, 0.74, to, 0.83, 0.03);
    ctx.fill();
  }
  // Vitre de la portière.
  const pane = [[1.3, 1.36], [1.42, 1.44], [1.93, 1.93], [2.03, 1.97], [2.5, 1.98], [2.5, 1.36]];
  ctx.lineJoin = 'round';
  ctx.fillStyle = ctx.strokeStyle = tone(PLASTIC);
  ctx.lineWidth = 0.07;
  polygon(ctx, pane);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = tone(GLASS);
  polygon(ctx, pane);
  ctx.fill();
  polygon(ctx, [[1.62, 1.36], [2, 1.75], [2.16, 1.75], [1.78, 1.36]]);
  ctx.fillStyle = 'rgba(190,210,222,.13)';
  ctx.fill();
  // Joints : portière, panneaux de la caisse.
  ctx.beginPath();
  ctx.moveTo(1.5, 0.52);
  ctx.lineTo(1.24, 1.0);
  ctx.lineTo(1.2, 1.36);
  ctx.lineTo(1.98, 2.1);
  ctx.lineTo(2.56, 2.1);
  ctx.lineTo(2.56, 0.52);
  ctx.closePath();
  seam(ctx);
  if (right) {
    ctx.fillStyle = tone(PLASTIC);
    ctx.fillRect(DOORWAY.to, 1.2, LENGTH - DOORWAY.to - 0.05, 0.035); // Rail de la porte coulissante
    ctx.fillRect(DOORWAY.from, 2.13, LENGTH - DOORWAY.from - 0.6, 0.03);
  } else {
    for (const [from, to] of PANELS) {
      rounded(ctx, from, 1.08, to, 2.12, 0.08);
      ctx.lineWidth = 0.02;
      ctx.strokeStyle = 'rgba(40,48,54,.16)';
      ctx.stroke();
    }
  }
  // Phare et feu arrière qui reviennent sur le flanc.
  ctx.fillStyle = '#c9d2d6';
  polygon(ctx, [[0, 0.8], [0, 1.0], [0.36, 1.08], [0.44, 0.97], [0.16, 0.8]]);
  ctx.fill();
  ctx.fillStyle = '#d98a2b';
  polygon(ctx, [[0.3, 1.03], [0.36, 1.08], [0.44, 0.97], [0.34, 0.92]]);
  ctx.fill();
  ctx.fillStyle = '#8f1f1c';
  ctx.fillRect(LENGTH - 0.07, 0.95, 0.07, 0.6);
  // Trappe à carburant.
  if (!right) {
    rounded(ctx, 2.7, 0.88, 2.9, 1.06, 0.03);
    seam(ctx, 0.008);
  }
  ctx.restore();

  text(ctx, 'CLEAN UP CREW', px(1.92), py(1.05), 34, tone(NAVY), 1.1 * sx);
  if (!right) {
    const [middle, width] = [px((PANELS[0][0] + PANELS[1][1]) / 2), (PANELS[1][1] - PANELS[0][0] - 0.24) * sx];
    text(ctx, 'CLEAN UP CREW', middle, py(1.77), 150, tone(NAVY), width);
    text(ctx, 'NETTOYAGE DE QUARTIER', middle, py(1.55), 46, tone(NAVY), width);
  }
  grime(ctx, 0, py(0.95), SIZE, 0.65 * sy, 0.4);

  // Trous : passages de roue et porte latérale.
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  for (const d of [WHEELS.front, WHEELS.rear]) {
    ctx.beginPath();
    ctx.ellipse(px(d), py(WHEELS.radius), WHEELS.arch * sx, WHEELS.arch * sy, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (right) {
    rounded(ctx, px(DOORWAY.from), py(DOORWAY.bottom), px(DOORWAY.to), py(DOORWAY.top), 34);
    ctx.fill();
  }
  ctx.restore();
}

export const paintSides = () => twin((ctx, tone) => {
  side(ctx, tone, true);
  side(ctx, tone, false);
});

/** Dessus : moitié haute de l'image. Avant et arrière : moitié basse. */
export const paintEnds = () => twin((ctx, tone) => {
  const half = SIZE / 2;
  ctx.fillStyle = tone(WHITE);
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Dessus : d vers la droite, z vers le bas.
  ctx.save();
  ctx.scale(SIZE / LENGTH, half / (HALF * 2));
  ctx.translate(0, HALF);
  ctx.fillStyle = tone(PLASTIC);
  polygon(ctx, [[0.84, -0.86], [0.77, 0], [0.84, 0.86], [1.0, 0.86], [0.93, 0], [1.0, -0.86]]);
  ctx.fill();
  ctx.fillStyle = tone(GLASS);
  polygon(ctx, [[0.98, -0.85], [0.92, 0], [0.98, 0.85], [1.74, 0.76], [1.7, 0], [1.74, -0.76]]);
  ctx.fill();
  ctx.fillStyle = 'rgba(190,210,222,.1)';
  polygon(ctx, [[0.95, -0.3], [1.72, 0.05], [1.72, 0.35], [0.95, 0.1]]);
  ctx.fill();
  // Essuie-glaces.
  ctx.lineWidth = 0.022;
  ctx.strokeStyle = '#08090a';
  for (const z of [-0.62, 0.12]) {
    ctx.beginPath();
    ctx.moveTo(0.95, z);
    ctx.lineTo(1.08, z + 0.6);
    ctx.stroke();
  }
  // Capot et nervures du toit.
  polygon(ctx, [[0.06, -0.72], [0.02, 0], [0.06, 0.72], [0.78, 0.84], [0.72, 0], [0.78, -0.84]]);
  seam(ctx, 0.012);
  for (let z = -0.6; z <= 0.61; z += 0.3) {
    rounded(ctx, 2.3, z - 0.035, 5.6, z + 0.035, 0.03);
    ctx.fillStyle = 'rgba(60,70,76,.13)';
    ctx.fill();
  }
  ctx.restore();

  // Avant, à gauche, et arrière, à droite : z en largeur, y vers le haut.
  const face = (left, draw) => {
    ctx.save();
    ctx.translate(left, half);
    ctx.beginPath();
    ctx.rect(0, 0, half, half);
    ctx.clip();
    ctx.save();
    ctx.transform(half / (HALF * 2), 0, 0, -half / TALL, half / 2, half);
    draw();
    ctx.restore();
    ctx.restore();
  };
  const pixel = (left, z, y) => [left + half / 2 + (z * half) / (HALF * 2), SIZE - (y * half) / TALL];
  const plate = (left, y) => {
    const [x, top] = pixel(left, 0, y);
    ctx.fillStyle = '#e8e8e2';
    rounded(ctx, x - 126, top - 22, x + 126, top + 22, 5);
    ctx.fill();
    ctx.fillStyle = '#2b4a9b';
    ctx.fillRect(x - 126, top - 22, 22, 44);
    ctx.fillRect(x + 104, top - 22, 22, 44);
    ctx.fillStyle = '#15181b';
    ctx.font = '700 36px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CU-150-CR', x, top + 13);
  };

  face(0, () => {
    ctx.fillStyle = tone(PLASTIC);
    ctx.fillRect(-HALF, 0, HALF * 2, 0.62);
    rounded(ctx, -0.5, 0.66, 0.5, 0.9, 0.05);
    ctx.fill();
    ctx.strokeStyle = '#0c0e10';
    ctx.lineWidth = 0.018;
    for (const y of [0.71, 0.76, 0.81, 0.86, 0.36, 0.41, 0.46]) {
      ctx.beginPath();
      ctx.moveTo(-0.46, y);
      ctx.lineTo(0.46, y);
      ctx.stroke();
    }
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#c9d2d6';
      polygon(ctx, [[s * 0.54, 0.7], [s * 0.56, 0.88], [s * 0.98, 1.0], [s * 0.98, 0.78]]);
      ctx.fill();
      ctx.fillStyle = '#6d777c';
      ctx.beginPath();
      ctx.arc(s * 0.67, 0.81, 0.062, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#f4f7f8';
      ctx.beginPath();
      ctx.arc(s * 0.67, 0.81, 0.045, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#d5dadc';
      ctx.beginPath();
      ctx.arc(s * 0.68, 0.42, 0.05, 0, 7);
      ctx.fill();
    }
  });
  plate(0, 0.55);

  face(half, () => {
    ctx.fillStyle = tone(NAVY);
    ctx.fillRect(-HALF, 0, HALF * 2, 1.5);
    ctx.fillStyle = tone(YELLOW);
    ctx.fillRect(-HALF, 1.5, HALF * 2, 0.12);
    ctx.fillStyle = tone(PLASTIC);
    ctx.fillRect(-HALF, 0, HALF * 2, 0.56);
    for (const s of [-1, 1]) {
      ctx.fillStyle = tone(GLASS);
      rounded(ctx, s * 0.1, 1.68, s * 0.74, 2.12, 0.06);
      ctx.fill();
      rounded(ctx, s * 0.015, 0.6, s * 0.86, 2.24, 0.06);
      seam(ctx, 0.012);
      ctx.fillStyle = '#9c2420';
      rounded(ctx, s * 0.9, 0.95, s * 1.0, 1.55, 0.02);
      ctx.fill();
      ctx.fillStyle = '#d98a2b';
      ctx.fillRect(Math.min(s * 0.91, s * 0.99), 1.3, 0.08, 0.1);
    }
  });
  plate(half, 0.95);
  grime(ctx, 0, half + half * 0.6, SIZE, half * 0.4, 0.4);
});
