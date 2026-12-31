import { TASKS } from './tasks/index.js';

/** Ce que rapportent des éléments finis d'une sorte de travail. */
export const taskPay = (task, elements) => elements.reduce((sum, element) => sum + TASKS[task].pay(element), 0);

/** Tout ce qu'un contrat rapporte, prime comprise. */
export const contractPay = ({ tasks, bonus }) =>
  Object.entries(tasks).reduce((sum, [task, elements]) => sum + taskPay(task, elements), bonus);
