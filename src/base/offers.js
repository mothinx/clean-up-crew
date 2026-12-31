import { CONTRACTS, missingRequirements } from '../contracts/index.js';
import { contractPay } from '../contracts/pay.js';
import { TASKS } from '../contracts/tasks/index.js';
import { euros } from '../dom.js';
import { placeOf } from '../places/index.js';

/** Tous les contrats, tels que le tableau du van les affiche. Ne connaît aucune sorte de travail par son nom. */
export const createOffers = (progress, contracts = CONTRACTS) => contracts.map((contract) => {
  const missing = missingRequirements(contract, progress);
  const tasks = Object.entries(contract.tasks);
  const pay = euros(contractPay(contract));
  return {
    contract,
    title: contract.title,
    client: contract.client,
    place: placeOf(contract).name,
    message: contract.message,
    difficulty: contract.difficulty,
    pay,
    work: [...tasks.map(([task, elements]) => TASKS[task].todo(elements.length)), pay].join(', '),
    warning: tasks.map(([task, elements]) => TASKS[task].notice?.(elements, progress)).filter(Boolean).join(' '),
    open: missing.length === 0,
    condition: missing.join(' '),
    done: progress.timesCompleted(contract.id) > 0,
  };
});
