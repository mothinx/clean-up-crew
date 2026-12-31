import './tips.css';
import { element, euros } from '../dom.js';

/** Demandes d'un contrat avec leur pourboire, ou une liste vide (et cachée) s'il n'en a pas. */
export const createWishList = ({ wishes = [] }) => element('ul', { className: 'wishes', hidden: wishes.length === 0 },
  ...wishes.map(({ text, tip }) => element('li', {}, `${text} `, element('strong', {}, `+${euros(tip)}`))));

/** Rappel des demandes du client pendant la partie, sous l'argent du joueur. */
export class WishDisplay {
  #panel = element('div', { id: 'wishes' });

  constructor() {
    document.getElementById('hud').append(this.#panel);
  }

  load(contract) {
    this.#panel.hidden = !contract.wishes?.length;
    this.#panel.replaceChildren('Pour un pourboire', createWishList(contract));
  }
}
