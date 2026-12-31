import { fewTrips, taskFirst } from '../tips/rules.js';
import { floor, onOuterWall, onSide } from './placement.js';
import { completed } from './requirements.js';

/** Presque que des détritus, aux quatre coins du quartier : une grande tournée de ramassage. */
export const retiree = {
  id: 'tournee',
  title: 'La dernière tournée',
  difficulty: 'Moyen',
  client: 'M. Kowalski, éboueur à la retraite',
  message: 'Quarante ans que je ramasse les poubelles de ce quartier. Mon dos dit stop, mais pas mes yeux : ils voient tout ce qui traîne.',
  thanks: 'Du travail propre. J’aurais été plus lent, mais j’aurais sifflé. Pensez à siffler.',
  visits: [
    {
      message: 'Je vous regarde depuis ma fenêtre. Pas pour surveiller, hein. Enfin, un peu. Le vent a tout ramené.',
      thanks: 'Vous savez, votre van, c’était le mien. Je suis content qu’il roule encore.',
    },
    {
      message: 'J’ai ressorti mon vieux gilet, juste pour vous encourager. Ça traîne encore, dehors !',
      thanks: 'Le quartier est entre de bonnes mains. Je peux enfin faire la sieste.',
    },
  ],
  wishes: [
    { text: 'Jeter tous les détritus avant de nettoyer une tache', tip: 30, granted: taskFirst('litter') },
    { text: 'Vider le sac 6 fois au plus', tip: 30, granted: fewTrips(6) },
  ],
  bonus: 157,
  requires: [completed('facile')],
  tasks: {
    stains: [
      onSide('moss', -14, 'west', 1.4, 11.2, 2.4),
      onOuterWall('moss', 'north', 9, 1.4, 2.6),
      floor('dust', -18, -1.6, 2.6),
      floor('dust', -7, 16.4, 2.4),
      floor('dust', 16, 2, 2.6),
      floor('mud', 7, -16, 2.4),
      floor('mud', -1, 1.8, 2.8),
    ],
    litter: [
      ['bag', -20.6, -14.2], ['bottle', -21.4, -2.6], ['can', -15.2, 0.4], ['pizza', -14.4, 5.4],
      ['cup', -11.4, 3.2], ['glass', -9.2, -4.6], ['chips', -8.4, 1.4], ['bag', -5.6, 9.2],
      ['bottle', -16.4, 17.4], ['can', -2.4, -3.2], ['paper', 0.8, 4.4], ['cup', 2.4, -1.4],
      ['glass', 2.2, 17.2], ['pizza', 3.6, 5.4], ['bag', 5.8, -9.4], ['chips', 7.8, -3.2],
      ['bottle', 8.4, 3.4], ['can', 13.8, -2.8], ['cup', 14.2, 3.4], ['paper', 13.6, -5.4],
      ['glass', 20.8, 1.6], ['pizza', 21.2, 5.2], ['bag', 20.6, 14.6], ['bottle', 12.8, 17.4],
      ['chips', -13.8, -17.2], ['paper', -20.8, 8.4], ['can', -8.4, -14.6], ['glass', 1.2, -17.4],
      ['paper', -19.2, 2.6], ['bag', -8.2, 16.9],
    ],
  },
};
