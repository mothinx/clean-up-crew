// Progression du joueur, sauvegardée dans le navigateur : argent, améliorations achetées, contrats terminés, objets rares.
// Ne connaît ni l'écran, ni la liste des contrats, des améliorations ou des objets : seulement leurs identifiants.
const STORAGE_KEY = 'clean-up-crew-progress';

const isCount = (value) => Number.isSafeInteger(value) && value >= 0;

/** Garde seulement les compteurs valides : { identifiant: entier positif }. */
function readCounts(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return new Map();
  return new Map(Object.entries(value).filter(([, count]) => isCount(count) && count > 0));
}

/** Lit une sauvegarde. Ce qui est absent ou abîmé repart de zéro, sans perdre le reste. */
export function parseProgress(text) {
  let saved = null;
  try {
    saved = JSON.parse(text);
  } catch {
    // Sauvegarde illisible : nouvelle partie.
  }
  return {
    money: isCount(saved?.money) ? saved.money : 0,
    upgrades: readCounts(saved?.upgrades),
    contracts: readCounts(saved?.contracts),
    finds: readCounts(saved?.finds),
  };
}

function browserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // Stockage bloqué par le navigateur.
  }
}

export class Progress {
  #storage;
  #data;
  #listeners = { change: new Set(), purchase: new Set(), find: new Set() };

  /** `storage` : où sauvegarder, ou null pour ne rien lire ni écrire. */
  constructor(storage = browserStorage()) {
    this.#storage = storage;
    let text = null;
    try {
      text = storage?.getItem(STORAGE_KEY) ?? null;
    } catch {
      // Stockage bloqué : la progression vaut pour cette visite.
    }
    this.#data = parseProgress(text);
  }

  /** Argent disponible, en euros entiers. */
  get money() {
    return this.#data.money;
  }

  earn(amount) {
    if (!isCount(amount)) throw new RangeError(`Gain invalide : ${amount}`);
    if (amount === 0) return;
    this.#data.money += amount;
    this.#changed();
  }

  /** Niveau acheté d'une amélioration : 0 si elle ne l'est pas. */
  upgradeLevel(id) {
    return this.#data.upgrades.get(id) ?? 0;
  }

  /** Paie `price` et monte l'amélioration d'un niveau. Renvoie faux, sans rien changer, s'il manque de l'argent. */
  buyUpgrade(id, price) {
    if (!isCount(price)) throw new RangeError(`Prix invalide : ${price}`);
    if (price > this.#data.money) return false;
    this.#data.money -= price;
    this.#data.upgrades.set(id, this.upgradeLevel(id) + 1);
    this.#changed();
    this.#tell('purchase', { id, level: this.upgradeLevel(id), price });
    return true;
  }

  /** Nombre de fois où un contrat a été terminé. */
  timesCompleted(contractId) {
    return this.#data.contracts.get(contractId) ?? 0;
  }

  /** Enregistre un contrat terminé et sa prime, en une seule sauvegarde. */
  completeContract(contractId, bonus) {
    if (!isCount(bonus)) throw new RangeError(`Prime invalide : ${bonus}`);
    this.#data.money += bonus;
    this.#data.contracts.set(contractId, this.timesCompleted(contractId) + 1);
    this.#changed();
  }

  /** Nombre de fois où un objet rare a été trouvé. */
  timesFound(findId) {
    return this.#data.finds.get(findId) ?? 0;
  }

  /** Ajoute un objet rare à la collection. */
  addFind(findId) {
    this.#data.finds.set(findId, this.timesFound(findId) + 1);
    this.#changed();
    this.#tell('find', { id: findId, count: this.timesFound(findId) });
  }

  /** Appelle `listener(progress)` à chaque changement. Renvoie la fonction qui arrête l'écoute. */
  onChange(listener) {
    return this.#listen('change', listener);
  }

  /** Appelle `listener({ id, level, price })` après chaque amélioration achetée. Renvoie la fonction qui arrête l'écoute. */
  onPurchase(listener) {
    return this.#listen('purchase', listener);
  }

  /** Appelle `listener({ id, count })` après chaque objet rare trouvé ; `count` vaut 1 la première fois. Renvoie la fonction qui arrête l'écoute. */
  onFind(listener) {
    return this.#listen('find', listener);
  }

  #listen(event, listener) {
    this.#listeners[event].add(listener);
    return () => this.#listeners[event].delete(listener);
  }

  #tell(event, value) {
    for (const listener of this.#listeners[event]) listener(value);
  }

  #changed() {
    const { money, upgrades, contracts, finds } = this.#data;
    try {
      this.#storage?.setItem(STORAGE_KEY, JSON.stringify({
        money, upgrades: Object.fromEntries(upgrades), contracts: Object.fromEntries(contracts), finds: Object.fromEntries(finds),
      }));
    } catch {
      // Stockage bloqué ou plein : la progression vaut pour cette visite.
    }
    this.#tell('change', this);
  }
}
