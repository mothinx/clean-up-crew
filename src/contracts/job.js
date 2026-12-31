import { grantedWishes } from '../tips/index.js';
import { CONTRACTS, isUnlocked } from './index.js';
import { LITTER_PAY } from './pay.js';
import { visitOf } from './visits.js';

/** Le contrat en cours : paie chaque tache et chaque détritus aussitôt, puis la prime et les pourboires à la fin. */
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
    this.log = []; // Ce qui a été fait, dans l'ordre : voir ../tips/rules.js.
    this.stains = { count: 0, pay: 0 };
    this.litter = { count: 0, pay: 0 };
  }

  update(dt) {
    this.seconds += dt;
  }

  stainCleaned(stain) {
    this.log.push({ kind: 'stain', type: stain.id });
    this.#pay(this.stains, 1, stain.type.pay);
  }

  litterThrown(count) {
    this.log.push({ kind: 'litter', count });
    this.#pay(this.litter, count, count * LITTER_PAY);
  }

  #pay(line, count, amount) {
    line.count += count;
    line.pay += amount;
    this.progress.earn(amount);
    this.onGain(amount);
  }

  /** Verse la prime et les pourboires, puis renvoie le bilan : `unlocked` liste les contrats qui viennent de s'ouvrir. */
  finish() {
    const { contract, progress, seconds, stains, litter } = this;
    const locked = CONTRACTS.filter((other) => !isUnlocked(other, progress));
    const { thanks } = visitOf(contract, progress.timesCompleted(contract.id));
    const tips = grantedWishes(contract, this.log);
    const extra = contract.bonus + tips.reduce((sum, { tip }) => sum + tip, 0);
    progress.completeContract(contract.id, extra);
    return {
      contract, thanks, seconds, stains, litter, tips,
      total: stains.pay + litter.pay + extra,
      unlocked: locked.filter((other) => isUnlocked(other, progress)),
    };
  }
}
