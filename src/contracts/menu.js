import './contracts.css';
import { element, euros, quote } from '../dom.js';
import { createWishList } from '../tips/wishList.js';
import { CONTRACTS, missingContract } from './index.js';
import { contractPay } from './pay.js';
import { visitOf } from './visits.js';

/** Liste des contrats. `onAccept(contract)` : le joueur en choisit un. */
export function createContractMenu(progress, onAccept) {
  const list = element('ul', { id: 'contracts' }, ...CONTRACTS.map((contract) => createCard(contract, progress, onAccept)));
  return element('div', {}, element('p', { id: 'savings' }, 'Votre argent : ', element('strong', {}, euros(progress.money))), list);
}

function createCard(contract, progress, onAccept) {
  const missing = missingContract(contract, progress);
  const times = progress.timesCompleted(contract.id);
  const accept = element('button', { type: 'button', disabled: missing !== null }, missing ? 'Verrouillé' : 'Accepter');
  accept.addEventListener('click', () => onAccept(contract));
  return element('li', { className: missing ? 'locked' : '' },
    element('div', { className: 'difficulty' }, contract.difficulty, times ? ' · Déjà fait ✓' : ''),
    element('h2', {}, contract.title),
    element('blockquote', {}, quote(visitOf(contract, times).message), element('cite', {}, contract.client)),
    element('div', { className: 'work' }, `${contract.stains.length} taches, ${contract.litter.length} détritus`),
    element('div', { className: 'pay' }, euros(contractPay(contract))),
    createWishList(contract),
    accept,
    element('div', { className: 'condition' }, missing ? `Terminez d’abord ${quote(missing.title)}.` : ''),
  );
}
