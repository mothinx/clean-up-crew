import './contracts.css';
import { element, euros, quote } from '../dom.js';

/** Bilan de paie d'un contrat terminé, tel que renvoyé par Job.finish(). */
export function createPaySummary({ contract, lines, total, unlocked }, money) {
  const row = (label, amount, className = '') =>
    element('tr', { className }, element('th', { scope: 'row' }, label), element('td', {}, euros(amount)));
  return element('div', {},
    element('blockquote', {}, quote(contract.thanks), element('cite', {}, contract.client)),
    element('table', { id: 'pay' }, element('tbody', {},
      ...lines.map(({ label, amount }) => row(label, amount)),
      row('Total gagné', total, 'total'),
      row('Votre argent', money),
    )),
    ...unlocked.map(({ title }) => element('p', { className: 'unlocked' }, `Nouveau contrat : ${quote(title)}`)),
  );
}
