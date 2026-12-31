import { CONTRACTS, missingContract } from '../contracts/index.js';
import { contractPay } from '../contracts/pay.js';
import { euros, quote } from '../dom.js';
import { STAIN_TYPES } from '../stains.js';
import { missingUpgrades } from '../upgrades/equipment.js';

/** Matériel à acheter pour tout nettoyer, en une phrase, ou une chaîne vide. */
function equipmentWarning({ stains }, progress) {
  const needs = stains.map(({ type, level }) => ({ tool: STAIN_TYPES[type].tool, level }));
  const missing = missingUpgrades(needs, (id) => progress.upgradeLevel(id));
  if (missing.length === 0) return '';
  return `Taches tenaces, à prévoir : ${missing.map(({ upgrade, level }) => `${upgrade.name} niveau ${level}`).join(', ')}`;
}

/** Tous les contrats, tels que le tableau du van les affiche. */
export const createOffers = (progress, contracts = CONTRACTS) => contracts.map((contract) => {
  const before = missingContract(contract, progress);
  return {
    contract,
    title: contract.title,
    client: contract.client,
    message: contract.message,
    difficulty: contract.difficulty,
    pay: euros(contractPay(contract)),
    work: `${contract.stains.length} taches, ${contract.litter.length} détritus, ${euros(contractPay(contract))}`,
    warning: equipmentWarning(contract, progress),
    open: before === null,
    condition: before ? `Terminez d’abord ${quote(before.title)}` : '',
    done: progress.timesCompleted(contract.id) > 0,
  };
});
