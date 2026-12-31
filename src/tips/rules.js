// Règles des pourboires. Une règle reçoit le journal du contrat terminé (`log` de Job, dans l'ordre :
// { task, elements } par tache nettoyée ou par sac vidé) et dit si la demande du client est exaucée.
// Pour une nouvelle règle, exporter ici une fonction qui renvoie (log) => vrai ou faux.

const isTask = (task) => (entry) => entry.task === task;
const isStain = isTask('stains');
const isStainOf = (types) => (entry) => isStain(entry) && entry.elements.every(({ type }) => types.includes(type));

/** Tout ce que `first` choisit est fait avant ce que `then` choisit. */
const before = (first, then) => (log) => {
  const start = log.findIndex(then);
  return log.some(first) && (start === -1 || log.findLastIndex(first) < start);
};

/** Une sorte de travail (clé de TASKS) est finie avant de commencer toutes les autres : `taskFirst('litter')`. */
export const taskFirst = (task) => before(isTask(task), (entry) => entry.task !== task);

/** Les taches de ces types sont nettoyées avant les autres taches. Le reste du travail ne compte pas. */
export const stainsFirst = (...types) => {
  const wanted = isStainOf(types);
  return before(wanted, (entry) => isStain(entry) && !wanted(entry));
};

/** Les taches de ces types sont nettoyées après les autres taches. Le reste du travail ne compte pas. */
export const stainsLast = (...types) => {
  const wanted = isStainOf(types);
  return before((entry) => isStain(entry) && !wanted(entry), wanted);
};

/** Tous les détritus sont jetés en `max` voyages au plus. */
export const fewTrips = (max) => (log) => {
  const trips = log.filter(isTask('litter')).length;
  return trips > 0 && trips <= max;
};
