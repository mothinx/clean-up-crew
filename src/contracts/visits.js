/**
 * Ce que dit le client selon le nombre de fois où son contrat a déjà été terminé : { message, thanks }.
 * La première fois, ceux du contrat. Ensuite, un élément de `visits` (facultatif) par retour ; le dernier se répète.
 */
export function visitOf({ message, thanks, visits = [] }, timesCompleted) {
  const all = [{ message, thanks }, ...visits];
  return all[Math.min(timesCompleted, all.length - 1)];
}
