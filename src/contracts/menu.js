import './contracts.css';
import { element, euros, quote } from '../dom.js';
import { CONTRACTS, missingContract } from './index.js';
import { STAIN_TYPES } from '../stains.js';
import { missingUpgrades, upgradeLabel } from '../upgrades/toughStains.js';
import { contractPay } from './pay.js';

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
    element('blockquote', {}, quote(contract.message), element('cite', {}, contract.client)),
    element('div', { className: 'work' }, `${contract.stains.length} taches, ${contract.litter.length} détritus`),
    element('div', { className: 'pay' }, euros(contractPay(contract))),
    ...createEquipmentNotice(contract, progress),
    accept,
    element('div', { className: 'condition' }, missing ? `Terminez d’abord ${quote(missing.title)}.` : ''),
  );
}

/** Prévient avant d'accepter : sans ces upgrades, les taches tenaces de ce contrat ne partiront pas. */
function createEquipmentNotice({ stains }, progress) {
  const needs = stains.map(({ type, level }) => ({ tool: STAIN_TYPES[type].tool, level }));
  const missing = missingUpgrades(needs, (id) => progress.upgradeLevel(id));
  if (!missing.length) return [];
  return [element('div', { className: 'equipment' }, `Taches tenaces. À acheter au magasin : ${missing.map(upgradeLabel).join(', ')}`)];
}
