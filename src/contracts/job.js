import { BONUSES } from './bonuses.js';
import { CONTRACTS, isUnlocked } from './index.js';
import { taskPay } from './pay.js';
import { TASKS } from './tasks/index.js';
import { visitOf } from './visits.js';

const sum = (amounts) => amounts.reduce((total, amount) => total + amount, 0);

/** Le contrat en cours : paie chaque élément fini aussitôt, puis les primes à la fin. Ne connaît aucune sorte de travail. */
export class Job {
  #completeListeners = [];
  #finishListeners = [];

  constructor(progress) {
    this.progress = progress;
    this.contract = null;
    this.reset();
  }

  /** `listener({ task, elements, pay })` : des éléments viennent d'être finis et payés. */
  onComplete(listener) {
    this.#completeListeners.push(listener);
  }

  /** `listener(bilan)` : le contrat vient d'être terminé et payé, voir finish(). */
  onFinish(listener) {
    this.#finishListeners.push(listener);
  }

  reset() {
    this.seconds = 0;
    this.extras = []; // Gains en plus du travail demandé : { label, amount }.
    this.log = []; // Travail fait, dans l'ordre : { task, elements, pay }.
  }

  update(dt) {
    this.seconds += dt;
  }

  /** Paie des éléments que le joueur vient de finir ensemble. */
  complete(task, elements) {
    const entry = { task, elements, pay: taskPay(task, elements) };
    this.log.push(entry);
    this.progress.earn(entry.pay);
    for (const listener of this.#completeListeners) listener(entry);
  }

  /** Paie un gain qui ne fait pas partie du travail demandé. `label` : sa ligne dans le bilan. */
  earnExtra(label, amount) {
    this.extras.push({ label, amount });
    this.progress.earn(amount);
  }

  /**
   * Verse les primes et renvoie le bilan. `lines` : la paie, ligne par ligne { label, amount }.
   * `thanks` : le mot du client. `unlocked` : les contrats qui viennent de s'ouvrir.
   */
  finish() {
    const { contract, progress, seconds } = this;
    const bonuses = BONUSES.flatMap((bonus) => bonus(this));
    const lines = [...this.#workLines(), ...this.extras, ...bonuses];
    const locked = CONTRACTS.filter((other) => !isUnlocked(other, progress));
    const { thanks } = visitOf(contract, progress.timesCompleted(contract.id));
    progress.completeContract(contract.id, sum(bonuses.map(({ amount }) => amount)));
    const result = {
      contract, thanks, seconds, lines,
      total: sum(lines.map(({ amount }) => amount)),
      unlocked: locked.filter((other) => isUnlocked(other, progress)),
    };
    for (const listener of this.#finishListeners) listener(result);
    return result;
  }

  #workLines() {
    return Object.keys(this.contract.tasks).map((task) => {
      const entries = this.log.filter((entry) => entry.task === task);
      return { label: TASKS[task].done(sum(entries.map(({ elements }) => elements.length))), amount: sum(entries.map(({ pay }) => pay)) };
    });
  }
}
