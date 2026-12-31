import { euros } from '../dom.js';
import { drawTexture } from './kit.js';

// Panneaux imprimés de la base : enseigne, rayons, étiquettes du van et tableau des contrats.
const NAVY = '#14202b';
const YELLOW = '#ffd34d';
const GREEN = '#2f9a72';
const PAPER = '#f6f4ec';
const GREY = '#8b949a';

function write(ctx, value, x, y, size, color, { align = 'left', weight = 700, width } = {}) {
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Arial, sans-serif`;
  ctx.fillText(value, x, y, width);
}

/** Coupe un texte en lignes d'une largeur donnée, `max` lignes au plus. */
function wrap(ctx, value, width, max) {
  const lines = [''];
  for (const word of value.split(' ')) {
    const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (ctx.measureText(longer).width <= width || !lines.at(-1)) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  if (lines.length > max) lines[max - 1] += '…';
  return lines.slice(0, max);
}

function pips(ctx, x, y, size, count, filled, on, off) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = i < filled ? on : off;
    ctx.beginPath();
    ctx.arc(x + i * size * 2.7, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Une image qu'on peut redessiner quand l'état du jeu change. */
class Board {
  constructor(width, height) {
    this.image = { width, height };
    this.texture = drawTexture(width, height, () => {});
    this.ctx = this.texture.image.getContext('2d');
  }

  redraw(draw) {
    this.ctx.clearRect(0, 0, this.image.width, this.image.height);
    draw(this.ctx);
    this.texture.needsUpdate = true;
  }
}

export const SHOP_SIGN = { width: 2048, height: 170 };
export const createShopSign = () => drawTexture(SHOP_SIGN.width, SHOP_SIGN.height, (ctx) => {
  ctx.fillStyle = '#1d3a34';
  ctx.fillRect(0, 0, 2048, 170);
  ctx.fillStyle = '#e8c46a';
  ctx.fillRect(0, 156, 2048, 5);
  ctx.fillRect(0, 9, 2048, 5);
  ctx.textAlign = 'center';
  ctx.font = '700 104px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#f3ead2';
  ctx.fillText('Au Coin Propre', 1024, 104);
  write(ctx, 'ÉQUIPEMENT', 60, 98, 42, '#e8c46a');
  write(ctx, 'DE NETTOYAGE', 1988, 98, 42, '#e8c46a', { align: 'right' });
});

const HEADER = { x: 0, y: 0, width: 1200, height: 200 };

/** Enseigne et étiquettes de prix d'un rayon, dans une seule image. */
export class SectionSign extends Board {
  static header = HEADER;

  constructor(levels) {
    super(1200, 512);
    this.step = Math.min(400, 1200 / levels);
  }

  /** Place de l'étiquette d'un niveau dans l'image. */
  card(i) {
    return { x: i * this.step, y: 212, width: this.step - 12, height: 300 };
  }

  /** `level` : niveau possédé. Le niveau suivant est le seul en vente. */
  draw({ name, levels }, level) {
    this.redraw((ctx) => {
      ctx.fillStyle = NAVY;
      ctx.fillRect(0, 0, HEADER.width, HEADER.height);
      ctx.fillStyle = YELLOW;
      ctx.fillRect(0, 184, HEADER.width, 16);
      write(ctx, name, 48, 122, 84, '#ffffff', { weight: 900, width: 860 });
      pips(ctx, 990, 94, 24, levels.length, level, YELLOW, '#40505d');
      levels.forEach((step, i) => {
        const { x, y, width, height } = this.card(i);
        const owned = i < level;
        const next = i === level;
        ctx.fillStyle = next ? YELLOW : owned ? '#dff1e8' : PAPER;
        ctx.fillRect(x, y, width, height);
        const ink = owned || next ? NAVY : GREY;
        write(ctx, `NIVEAU ${i + 1}`, x + 24, y + 48, 30, owned ? GREEN : ink);
        write(ctx, step.name, x + 24, y + 104, 42, ink, { weight: 900, width: width - 48 });
        if (owned) write(ctx, 'ACHETÉ', x + 24, y + 236, 66, GREEN, { weight: 900, width: width - 48 });
        else write(ctx, euros(step.price), x + 24, y + 240, 92, ink, { weight: 900, width: width - 48 });
      });
    });
  }
}

export const VAN_LABEL = { width: 512, height: 112 };

/** Étiquettes des emplacements du van : une bande par matériel. */
export class VanLabels extends Board {
  constructor(count) {
    super(VAN_LABEL.width, VAN_LABEL.height * count);
  }

  /** `slots` : [{ name, level, max }] */
  draw(slots) {
    this.redraw((ctx) => slots.forEach(({ name, level, max }, i) => {
      const y = i * VAN_LABEL.height;
      ctx.fillStyle = NAVY;
      ctx.fillRect(0, y, 512, 104);
      write(ctx, name, 20, y + 46, 38, '#ffffff', { width: 472 });
      pips(ctx, 36, y + 78, 13, max, level, YELLOW, '#4a5a67');
      write(ctx, level === max ? 'AU MAXIMUM' : `NIVEAU ${level}`, 492, y + 89, 28, level ? YELLOW : '#a9b8c4', { align: 'right' });
    }));
  }
}

const SHEET = { top: 118, gap: 24, perPage: 6 };

/** Tableau des contrats, sur la porte du van : une feuille aimantée par contrat, six par page. */
export class ContractBoard extends Board {
  constructor(count) {
    super(1400, 1000);
    this.slots = Math.min(SHEET.perPage, count);
    this.pages = Math.ceil(count / SHEET.perPage);
    this.columns = Math.min(3, this.slots);
    this.rows = Math.ceil(this.slots / this.columns);
  }

  /** Place de la feuille `i` d'une page, en pixels. */
  sheet(i) {
    const { columns, rows } = this;
    const width = (1400 - SHEET.gap * (columns + 1)) / columns;
    const height = (1000 - SHEET.top - SHEET.gap * rows) / rows;
    return {
      x: SHEET.gap + (i % columns) * (width + SHEET.gap), y: SHEET.top + Math.floor(i / columns) * (height + SHEET.gap), width, height,
    };
  }

  /** Coin qui tourne la page. */
  get corner() {
    return { x: 900, y: 16, width: 476, height: 86 };
  }

  /** `offers` : tous les contrats, voir offers.js. `page` : à partir de 0. */
  draw(offers, page) {
    this.redraw((ctx) => {
      ctx.fillStyle = '#eef1f1';
      ctx.fillRect(0, 0, 1400, 1000);
      write(ctx, 'CONTRATS', 36, 80, 68, NAVY, { weight: 900 });
      if (this.pages > 1) write(ctx, `Page ${page + 1} sur ${this.pages}  ▶`, 1364, 76, 44, '#4b6a86', { align: 'right' });
      offers.slice(page * this.slots, (page + 1) * this.slots).forEach((offer, i) => this.#sheet(ctx, offer, this.sheet(i)));
    });
  }

  #sheet(ctx, { title, client, place, message, difficulty, pay, open, done }, { x, y, width, height }) {
    ctx.save();
    ctx.shadowColor = 'rgba(20,32,43,.35)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = open ? '#fffdf4' : '#dfe2e1';
    ctx.fillRect(x, y, width, height);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x + width / 2, y + 16, 15, 0, Math.PI * 2);
    ctx.fillStyle = open ? '#c8402f' : '#6f777b';
    ctx.fill();
    const ink = open ? NAVY : '#6b7478';
    const soft = open ? '#4b6a86' : ink;
    const left = x + 26;
    const inner = width - 52;
    write(ctx, `${difficulty} · ${place}`.toUpperCase(), left, y + 72, 30, soft, { width: inner });
    ctx.font = '900 46px Arial, sans-serif';
    const titleLines = wrap(ctx, title, inner, 3);
    titleLines.forEach((line, n) => write(ctx, line, left, y + 128 + n * 50, 46, ink, { weight: 900, width: inner }));
    let at = y + 128 + titleLines.length * 50;
    write(ctx, client, left, at, 32, soft, { width: inner });
    at += 58;
    ctx.font = '400 34px Arial, sans-serif';
    const room = Math.floor((y + height - 100 - at) / 44);
    if (room > 0) wrap(ctx, message, inner, room).forEach((line, n) => write(ctx, line, left, at + n * 44, 34, ink, { weight: 400 }));
    write(ctx, open ? pay : 'FERMÉ', left, y + height - 34, 60, open ? GREEN : ink, { weight: 900, width: done ? inner - 170 : inner });
    if (!done) return;
    ctx.save();
    ctx.translate(x + width - 88, y + height - 58);
    ctx.rotate(-0.2);
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 6;
    ctx.strokeRect(-72, -32, 144, 58);
    write(ctx, 'FAIT', 0, 15, 46, GREEN, { align: 'center', weight: 900 });
    ctx.restore();
  }
}
