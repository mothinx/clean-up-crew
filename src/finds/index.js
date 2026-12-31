import { DUPLICATE_FIND_PAY } from '../balance.js';
import { camera } from './camera.js';
import { cassette } from './cassette.js';
import { duck } from './duck.js';
import { gnome } from './gnome.js';
import { trophy } from './trophy.js';
import { watch } from './watch.js';

/**
 * Objets rares, dans l'ordre de la collection. Un seul est caché par contrat, à l'une de ses `hidingSpots`.
 * id : écrit dans la sauvegarde du joueur, à ne jamais changer. name, icon, description : affichés au joueur.
 * reward : euros gagnés la première fois. build() : modèle 3D posé sur le sol, voir parts.js.
 */
export const FINDS = [
  duck,
  gnome,
  cassette,
  camera,
  watch,
  trophy,
];

/** Range un objet trouvé dans la collection et le paie. Renvoie { isNew, pay }. */
export function collectFind(find, progress, job) {
  const isNew = progress.timesFound(find.id) === 0;
  const pay = isNew ? find.reward : DUPLICATE_FIND_PAY;
  progress.addFind(find.id);
  job.earnExtra(`Objet rare : ${find.name}`, pay);
  return { isNew, pay };
}

/** Objet à cacher : un de ceux qui manquent, ou n'importe lequel une fois la collection complète. */
export function chooseFind(progress, random = Math.random) {
  const missing = FINDS.filter(({ id }) => progress.timesFound(id) === 0);
  return pick(missing.length ? missing : FINDS, random);
}

export const pick = (list, random) => list[Math.floor(random() * list.length)];
