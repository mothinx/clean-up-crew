import './money.css';
import { element, euros } from './dom.js';

/** Argent du joueur pendant la partie : total en haut à droite et gain qui s'envole près du viseur. */
export class MoneyDisplay {
  #hud = document.getElementById('hud');
  #total = element('strong');

  constructor(progress) {
    this.#hud.append(element('div', { id: 'money' }, this.#total));
    const show = () => { this.#total.textContent = euros(progress.money); };
    progress.onChange(show);
    show();
  }

  showGain(amount) {
    const gain = element('div', { className: 'gain' }, `+${euros(amount)}`);
    // `animationcancel` : une pause cache l'affichage et interrompt l'animation.
    for (const event of ['animationend', 'animationcancel']) gain.addEventListener(event, () => gain.remove());
    this.#hud.append(gain);
  }
}
