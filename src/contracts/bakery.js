import { fewTrips, stainsFirst } from '../tips/rules.js';
import { floor, onFront, onSide, tag } from './placement.js';
import { completed } from './requirements.js';

/** De la boue partout sur la chaussée : la serpillière d'abord, dans la moitié est du quartier. */
export const bakery = {
  id: 'boulangerie',
  title: 'Avant la première fournée',
  difficulty: 'Facile',
  client: 'Mme Lopes, boulangère',
  message: 'Mme Perrin ne parle que de vous ! Mon camion a livré la farine sous la pluie : il y a de la boue partout. J’ouvre bientôt.',
  thanks: 'Mes clients croient que la rue est neuve. Il vous reste une miette de croissant sur le menton.',
  visits: [{
    message: 'Le camion est repassé. Le chauffeur s’est excusé, la boue, non. Je vous garde deux croissants au chaud.',
    thanks: 'Depuis que la rue brille, je vends deux fois plus de brioches. Tenez, c’est pour la route !',
  }],
  wishes: [
    { text: 'Nettoyer toute la boue avant les autres taches', tip: 25, granted: stainsFirst('mud') },
    { text: 'Vider le sac 4 fois au plus', tip: 15, granted: fewTrips(4) },
  ],
  bonus: 70,
  requires: [completed('facile')],
  tasks: {
    stains: [
      onFront('graffiti', 'north', 1.32, 1.35, 1.6, tag('CREPES', 226, 150, 36)),
      onSide('moss', 0, 'east', 1.3, 11.4, 2.4),
      onSide('moss', 14, 'east', 1.4, -11.4, 2.4),
      floor('mud', 2, 1.8, 2.6),
      floor('mud', 6.5, -1.6, 2.6),
      floor('mud', 11, 1.4, 2.8),
      floor('mud', 15.5, -1.8, 2.6),
      floor('mud', 19.5, 1.6, 2.4),
      floor('mud', 11.2, 5.2, 2.0),
      floor('mud', 1.6, -5.2, 2.0),
      floor('dust', 16.4, 5.2, 2.1),
      floor('dust', 9.5, -5.2, 2.1),
      floor('dust', 7, 14.6, 2.4),
      floor('dust', 7, -15.6, 2.4),
    ],
    litter: [
      ['bag', 5.8, -9.4], ['paper', 0.8, 4.4], ['cup', 4.2, 0.2], ['cup', 8.6, 3.4],
      ['chips', 13.2, 3.1], ['pizza', 17.2, -5.6], ['paper', 20.4, -1.8], ['bag', 20.6, 8.8],
      ['can', 13.8, -2.8], ['cup', 3.4, -5.4], ['bottle', 12.8, 17.4], ['paper', 20.6, 14.6],
      ['glass', 21.2, 5.2], ['can', 7.8, -3.2], ['bottle', 1.2, -17.4], ['chips', -2.4, -3.2],
    ],
  },
};
