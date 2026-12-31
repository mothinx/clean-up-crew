// Conditions pour ouvrir un contrat, à mettre dans son `requires`. Pour en ajouter une, écrire ici une
// fonction qui renvoie met(progress), vrai si elle est remplie, et text(contracts), ce que le joueur doit faire.
import { quote } from '../dom.js';

/** Avoir déjà terminé un autre contrat. */
export const completed = (contractId) => ({
  met: (progress) => progress.timesCompleted(contractId) > 0,
  text: (contracts) => `Terminez d’abord ${quote(contracts.find(({ id }) => id === contractId).title)}.`,
});
