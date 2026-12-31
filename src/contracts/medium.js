import { stainsFirst, taskFirst } from '../tips/rules.js';
import { floor, onFront, onOuterWall, onSide, tag, tough } from './placement.js';
import { completed } from './requirements.js';

/** Tout le quartier, avec les trois outils à parts égales. */
export const medium = {
  id: 'moyen',
  title: 'Le grand ménage du quartier',
  difficulty: 'Moyen',
  client: 'M. Diallo, gardien',
  message: 'Ils ont encore tagué les murs, et la pluie a fait le reste. J’ai fait trois rues avant celle-ci, je vous la laisse.',
  thanks: 'Impeccable. Je dirai aux tagueurs que vous repassez demain.',
  visits: [{
    message: 'Ils ont retagué. L’orthographe ne s’améliore pas. Vous connaissez le chemin.',
    thanks: 'Un mur sans faute, enfin. Je vais le regarder un moment avant de rentrer.',
  }],
  wishes: [
    { text: 'Effacer tous les graffitis avant les autres taches', tip: 30, granted: stainsFirst('graffiti') },
    { text: 'Jeter tous les détritus avant de nettoyer une tache', tip: 25, granted: taskFirst('litter') },
  ],
  bonus: 120,
  requires: [completed('facile')],
  tasks: {
    stains: [
      onFront('graffiti', 'north', -12.68, 1.35, 1.6, tag('CRASS', 226, 150, 36)),
      onSide('moss', -14, 'east', 1.4, -11, 2.4),
      tough(1, onSide('graffiti', 0, 'west', 1.6, -11.6, 2.6, tag('BEURK', 38, 128, 190))),
      onFront('moss', 'north', 3.2, 1.0, 1.9),
      onSide('graffiti', 14, 'west', 1.5, -10.6, 2.4, tag('SALE', 206, 52, 120)),
      onFront('moss', 'south', -15.6, 1.3, 2.2),
      onFront('graffiti', 'south', -1.32, 1.4, 1.6, tag('ZONE', 70, 160, 90)),
      tough(1, onSide('moss', 0, 'east', 1.3, 11.4, 2.4)),
      onOuterWall('graffiti', 'east', 1.2, 1.5, 2.8, tag('POUAH', 128, 84, 190)),
      onOuterWall('moss', 'north', -7, 1.4, 2.4),
      floor('dust', -15, 1.6, 2.4),
      floor('dust', -4, 5.2, 2.1),
      floor('dust', 9.5, -5.2, 2.1),
      floor('dust', 16, 2, 2.6),
      floor('dust', 7, 14.6, 2.4),
      floor('mud', -9.5, -2.2, 2.4),
      floor('dust', -17.5, 5.2, 2.0),
      floor('mud', 1.5, 0.8, 2.8),
      tough(1, floor('mud', 11.2, 5.2, 2.0)),
      tough(1, floor('mud', -2.6, -5.2, 2.0)),
    ],
    litter: [
      ['can', -17.6, -1.2], ['chips', -12.2, 2.8], ['pizza', -11.6, -5.4],
      ['bag', -19.8, 9.6], ['paper', -5.8, 1.1], ['glass', -5.6, -8.6],
      ['bottle', -3.2, 3.2], ['cup', 2.6, -3.1], ['bag', -8.2, 16.9],
      ['chips', 3.4, 5.6], ['can', 7.6, -2.2], ['paper', 6.4, -9.2],
      ['bottle', 1.2, -17.4], ['cup', 13.2, 3.1], ['glass', 12.6, 17.6],
      ['pizza', 17.2, -5.6], ['bag', 20.6, 8.8], ['bottle', 20.4, -1.8],
    ],
  },
  hidingSpots: [[14, -17.4], [7, -13.8], [0.5, 17.5], [-14, 17.4], [22.2, -13], [-23.2, -18.2]],
};
