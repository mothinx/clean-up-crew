import './contracts.css';
import { element, euros, quote } from '../dom.js';
import { CONTRACTS, missingRequirements } from './index.js';
import { contractPay } from './pay.js';
import { TASKS } from './tasks/index.js';

/** Liste des contrats. `onAccept(contract)` : le joueur en choisit un. */
export function createContractMenu(progress, onAccept) {
  const list = element('ul', { id: 'contracts' }, ...CONTRACTS.map((contract) => createCard(contract, progress, onAccept)));
  return element('div', {}, element('p', { id: 'savings' }, 'Votre argent : ', element('strong', {}, euros(progress.money))), list);
}

function createCard(contract, progress, onAccept) {
  const missing = missingRequirements(contract, progress);
  const locked = missing.length > 0;
  const work = Object.entries(contract.tasks).map(([task, elements]) => TASKS[task].todo(elements.length));
  const notices = Object.entries(contract.tasks).flatMap(([task, elements]) => TASKS[task].notice?.(elements, progress) || []);
  const times = progress.timesCompleted(contract.id);
  const accept = element('button', { type: 'button', disabled: locked }, locked ? 'Verrouillé' : 'Accepter');
  accept.addEventListener('click', () => onAccept(contract));
  return element('li', { className: locked ? 'locked' : '' },
    element('div', { className: 'difficulty' }, contract.difficulty, times ? ' · Déjà fait ✓' : ''),
    element('h2', {}, contract.title),
    element('blockquote', {}, quote(contract.message), element('cite', {}, contract.client)),
    element('div', { className: 'work' }, work.join(', ')),
    element('div', { className: 'pay' }, euros(contractPay(contract))),
    ...notices.map((notice) => element('div', { className: 'notice' }, notice)),
    accept,
    element('div', { className: 'condition' }, missing.join(' ')),
  );
}
