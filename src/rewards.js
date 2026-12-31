import { TASKS } from './contracts/tasks/index.js';

const MONEY = { url: new URL('./sounds/money.mp3', import.meta.url), level: 0.45, delay: 0.12 };
// En retard : la dernière tache finie et sa paie s'entendent d'abord.
const CONTRACT = { url: new URL('./sounds/contract.mp3', import.meta.url), level: 0.55, delay: 0.45 };
const UPGRADE = { url: new URL('./sounds/upgrade.mp3', import.meta.url), level: 0.55 };
const FIND = { url: new URL('./sounds/find.mp3', import.meta.url), level: 0.55 };

/**
 * Sons de récompense. Pour chacun : `sounds`, ce qu'il peut jouer, à charger d'avance, et
 * listen({ job, progress }, play), qui s'abonne à un événement du jeu et appelle play(son).
 * Une nouvelle récompense = une entrée ici. Le format d'un son est décrit dans audio.js.
 */
export const REWARDS = [
  // Travail fini : chaque sorte de travail a son propre son, déclaré dans contracts/tasks/.
  {
    sounds: Object.values(TASKS).flatMap(({ sound }) => sound ?? []),
    listen: ({ job }, play) => job.onComplete(({ task }) => { if (TASKS[task].sound) play(TASKS[task].sound); }),
  },
  // Argent gagné.
  {
    sounds: [MONEY],
    listen: ({ job }, play) => job.onComplete(({ pay }) => { if (pay > 0) play(MONEY); }),
  },
  // Contrat terminé.
  {
    sounds: [CONTRACT],
    listen: ({ job }, play) => job.onFinish(() => play(CONTRACT)),
  },
  // Amélioration achetée.
  {
    sounds: [UPGRADE],
    listen: ({ progress }, play) => progress.onPurchase(() => play(UPGRADE)),
  },
  // Objet rare : la mélodie la première fois seulement, sa paie à chaque fois.
  {
    sounds: [FIND],
    listen: ({ progress }, play) => progress.onFind(({ count }) => {
      if (count === 1) play(FIND);
      play(MONEY);
    }),
  },
];

export const rewardSounds = () => REWARDS.flatMap(({ sounds }) => sounds);
