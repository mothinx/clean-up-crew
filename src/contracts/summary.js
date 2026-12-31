import './contracts.css';
import { element, euros, quote } from '../dom.js';

/** Bilan de paie d'un contrat terminé, tel que renvoyé par Job.finish(). */
export function createPaySummary({ contract, thanks, stains, litter, tips, total, unlocked }, money) {
  const row = (label, amount, className = '') =>
    element('tr', { className }, element('th', { scope: 'row' }, label), element('td', {}, euros(amount)));
  return element('div', {},
    element('blockquote', {}, quote(thanks), element('cite', {}, contract.client)),
    element('table', { id: 'pay' }, element('tbody', {},
      row(`${stains.count} taches nettoyées`, stains.pay),
      row(`${litter.count} détritus jetés`, litter.pay),
      row('Prime de fin de contrat', contract.bonus),
      ...tips.map(({ text, tip }) => row(`Pourboire : ${text}`, tip, 'tip')),
      row('Total gagné', total, 'total'),
      row('Votre argent', money),
    )),
    ...unlocked.map(({ title }) => element('p', { className: 'unlocked' }, `Nouveau contrat : ${quote(title)}`)),
  );
}
