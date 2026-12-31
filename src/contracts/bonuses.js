import { tips } from '../tips/index.js';

/**
 * Ce qui s'ajoute à la paie à la fin d'un contrat, dans l'ordre du bilan. Chaque règle reçoit le Job terminé
 * (`contract`, `seconds`, `log`) et renvoie des lignes { label, amount }, en euros entiers. Une liste vide : rien.
 * Pour en ajouter une, une ligne ici : elle est versée et affichée sans autre changement.
 */
export const BONUSES = [
  ({ contract }) => [{ label: 'Prime de fin de contrat', amount: contract.bonus }],
  tips,
];
