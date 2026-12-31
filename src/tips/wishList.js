import './tips.css';
import { element, euros } from '../dom.js';

const createWishList = (wishes) => element('ul', {},
  ...wishes.map(({ text, tip }) => element('li', {}, `${text} `, element('strong', {}, `+${euros(tip)}`))));

/** Rappel des demandes du client pendant la partie, sous l'argent du joueur. */
export class WishDisplay {
  #panel = element('div', { id: 'wishes' });

  constructor() {
    document.getElementById('hud').append(this.#panel);
  }

  /** Sans contrat ou sans demande, rien ne s'affiche. */
  show({ wishes = [] } = {}) {
    this.#panel.hidden = wishes.length === 0;
    this.#panel.replaceChildren('Pour un pourboire', createWishList(wishes));
  }
}
