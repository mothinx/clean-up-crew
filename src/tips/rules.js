// Règles des pourboires. Une règle reçoit le journal du contrat terminé et dit si la demande du client est exaucée.
// Journal, dans l'ordre : { kind: 'stain', type } par tache nettoyée, { kind: 'litter', count } par sac vidé.
// Pour une nouvelle règle, exporter ici une fonction qui renvoie (journal) => vrai ou faux.

const isStain = (...types) => ({ kind, type }) => kind === 'stain' && (types.length === 0 || types.includes(type));
const isLitter = ({ kind }) => kind === 'litter';

/** Tout ce que `first` choisit est fait avant ce que `then` choisit. */
const before = (first, then) => (log) => {
  const start = log.findIndex(then);
  return log.some(first) && (start === -1 || log.findLastIndex(first) < start);
};

/** Les taches de ces types sont nettoyées avant toutes les autres. Les détritus ne comptent pas. */
export const stainsFirst = (...types) => {
  const wanted = isStain(...types);
  return before(wanted, (entry) => entry.kind === 'stain' && !wanted(entry));
};

/** Les taches de ces types sont nettoyées après toutes les autres. Les détritus ne comptent pas. */
export const stainsLast = (...types) => {
  const wanted = isStain(...types);
  return before((entry) => entry.kind === 'stain' && !wanted(entry), wanted);
};

/** Tous les détritus sont jetés avant de finir la première tache. */
export const litterFirst = () => before(isLitter, isStain());

/** Tous les détritus sont jetés en `max` voyages au plus. */
export const fewTrips = (max) => (log) => {
  const trips = log.filter(isLitter).length;
  return trips > 0 && trips <= max;
};
