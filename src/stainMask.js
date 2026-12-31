/** Image RGBA d'une tache, dont on efface l'alpha là où passe l'outil. */
export class StainMask {
  constructor(data, size) {
    this.original = data.slice();
    this.data = data;
    this.size = size;
    this.total = this.#sumAlpha();
    this.left = this.total;
  }

  #sumAlpha() {
    let sum = 0;
    for (let i = 3; i < this.data.length; i += 4) sum += this.data[i];
    return sum;
  }

  /** Part de saleté encore visible, de 1 (intacte) à 0 (propre). */
  get remaining() {
    return this.left / this.total;
  }

  /** Pourcentage nettoyé affiché au joueur : 100 dès que le reste passe sous `threshold`, jamais avant. */
  cleanedPercent(threshold) {
    if (this.remaining < threshold) return 100;
    return Math.min(99, Math.floor(((1 - this.remaining) / (1 - threshold)) * 100));
  }

  /**
   * Retire `amount` d'alpha (0-255) au centre du disque, moins vers le bord.
   * u, v et radius sont en fraction de l'image. Renvoie true si quelque chose a changé.
   */
  erase(u, v, radius, amount) {
    const { data, size } = this;
    const cx = u * size;
    const cy = v * size;
    const r = radius * size;
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(size - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(size - 1, Math.ceil(cy + r));
    let removed = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const distance = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
        if (distance >= 1) continue;
        const i = (y * size + x) * 4 + 3;
        // Arrondi au supérieur : même un outil lent finit toujours par effacer.
        const take = Math.min(data[i], Math.ceil(amount * Math.min(1, 2 * (1 - distance))));
        data[i] -= take;
        removed += take;
      }
    }
    this.left -= removed;
    return removed > 0;
  }

  reset() {
    this.data.set(this.original);
    this.left = this.total;
  }
}
