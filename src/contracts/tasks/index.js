import { litter } from './litter.js';
import { stains } from './stains.js';

/**
 * Sortes de travail qu'un contrat peut demander. Pour chacune : todo(nombre) et done(nombre), ses textes
 * dans la liste des contrats et sur la paie, et pay(élément), ce que rapporte un élément fini, en euros.
 * Au besoin, notice(éléments, progress) : ce que le joueur doit savoir avant d'accepter, ou '', et
 * sound : le son joué quand des éléments sont finis (voir rewards.js).
 *
 * Pour en ajouter une : son fichier ici, une ligne dans TASKS, et un système dans la liste de main.js avec
 * `task` (sa clé dans TASKS), load(éléments) et `done`. Il prévient de chaque élément fini avec
 * job.complete(clé, éléments). La liste des contrats, la paie et le bilan suivent sans changement.
 * Ses `chores`, [{ position, isDone() }], ranimeront les alentours de chaque élément fini (voir ../../revival/life.js).
 */
export const TASKS = {
  stains,
  litter,
};

/** Donne à chaque système le travail que le contrat lui demande, ou une liste vide. */
export function loadTasks(contract, systems) {
  const workers = systems.filter(({ task }) => task);
  for (const task of Object.keys(contract.tasks)) {
    if (!workers.some((system) => system.task === task)) throw new Error(`Aucun système ne gère le travail « ${task} » du contrat ${contract.id}`);
  }
  for (const system of workers) system.load(contract.tasks[system.task] ?? []);
}
