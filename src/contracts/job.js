import { findPay } from '../finds/index.js';
import { CONTRACTS, isUnlocked } from './index.js';
import { LITTER_PAY } from './pay.js';

/** Le contrat en cours : paie chaque tache et chaque détritus aussitôt, puis la prime à la fin. */
export class Job {
  /** `onGain(montant)` : appelée à chaque gain en jeu, pour l'afficher. */
  constructor({ progress, onGain }) {
    this.progress = progress;
    this.onGain = onGain;
    this.contract = null;
    this.reset();
  }

  load(contract) {
    this.contract = contract;
  }

  reset() {
    this.seconds = 0;
    this.stains = { count: 0, pay: 0 };
    this.litter = { count: 0, pay: 0 };
    this.finds = { count: 0, pay: 0 };
  }

  update(dt) {
    this.seconds += dt;
  }

  stainCleaned(stain) {
    this.#pay(this.stains, 1, stain.type.pay);
  }

  litterThrown(count) {
    this.#pay(this.litter, count, count * LITTER_PAY);
  }

  /** Le joueur a trouvé un objet rare. Renvoie vrai si c'est la première fois. */
  findPicked(find) {
    const isNew = this.progress.timesFound(find.id) === 0;
    const amount = findPay(find, this.progress);
    this.progress.addFind(find.id, amount);
    this.#count(this.finds, 1, amount);
    return isNew;
  }

  #pay(line, count, amount) {
    this.progress.earn(amount);
    this.#count(line, count, amount);
  }

  #count(line, count, amount) {
    line.count += count;
    line.pay += amount;
    this.onGain(amount);
  }

  /** Verse la prime et renvoie le bilan : `unlocked` liste les contrats qui viennent de s'ouvrir. */
  finish() {
    const { contract, progress, seconds, stains, litter, finds } = this;
    const locked = CONTRACTS.filter((other) => !isUnlocked(other, progress));
    progress.completeContract(contract.id, contract.bonus);
    return {
      contract, seconds, stains, litter, finds,
      total: stains.pay + litter.pay + finds.pay + contract.bonus,
      unlocked: locked.filter((other) => isUnlocked(other, progress)),
    };
  }
}
