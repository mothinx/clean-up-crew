import { floor, onFacade } from '../places/alley/placement.js';
import { tag } from '../places/placement.js';
import { fewTrips, stainsFirst } from '../tips/rules.js';
import { completed } from './requirements.js';

/** La ruelle derrière un restaurant : murs tagués, cour de livraison et sol encombré. */
export const alley = {
  id: 'ruelle',
  title: 'La ruelle de Chez Lulu',
  difficulty: 'Moyen',
  place: 'ruelle',
  client: 'Lulu, restauratrice',
  message: 'Les livreurs refusent d’entrer et le chat aussi. L’inspecteur passe demain, et je préfère qu’il parle de ma tarte.',
  thanks: 'Le chat est revenu, les livreurs aussi. Il y a une part de tarte pour vous à la porte de service.',
  visits: [{
    message: 'L’inspecteur a repris deux fois de la tarte. Depuis, toute la ville passe par ma ruelle, et ça se voit.',
    thanks: 'Le chat vous attend sur le pas de la porte. D’habitude, il ne fait ça que pour le poissonnier.',
  }],
  wishes: [
    { text: 'Balayer tout le verre avant les autres taches, pour les pattes du chat', tip: 30, granted: stainsFirst('shards') },
    { text: 'Vider le sac 4 fois au plus', tip: 25, granted: fewTrips(4) },
  ],
  bonus: 150,
  requires: [completed('moyen')],
  tasks: {
    stains: [
      onFacade('graffiti', 'garage', -14.1, 1.45, 2.3, tag('CHAOS', 206, 52, 120)),
      onFacade('poster', 'flats', -13.4, 1.45, 2.3),
      onFacade('graffiti', 'flats', -7, 1.5, 2.4, tag('BOUH', 226, 150, 36)),
      onFacade('graffiti', 'workshop', -2.6, 1.5, 2.8, tag('RUELLE', 38, 128, 190)),
      onFacade('moss', 'yardWest', -1.1, 1.35, 2.3),
      onFacade('cobweb', 'yardEast', -2.2, 1.6, 2.2),
      onFacade('poster', 'shop', 0.2, 1.5, 2.5),
      onFacade('cobweb', 'depot', 7.7, 1.6, 2.2),
      onFacade('graffiti', 'depot', 12.9, 1.5, 2.3, tag('OUPS', 206, 52, 120)),
      onFacade('moss', 'bakery', 13.2, 1.35, 2.3),
      floor('dust', -12.6, 4.8, 2.3),
      floor('oil', -9.4, 3.9, 2.4),
      floor('shards', -6.2, 2.4, 2.2),
      floor('mud', -3, 4.5, 2.4),
      floor('gum', 0.3, 2.5, 2.3),
      floor('mud', 3.2, 3.2, 2.4),
      floor('dust', 6.6, 4.8, 2.3),
      floor('shards', 9.6, 2.8, 2.3),
      floor('dust', 12.2, 4.6, 2.3),
      floor('oil', 3.2, -3.4, 2.4),
      floor('dust', 6.2, -1.4, 2.5),
    ],
    litter: [
      ['bag', -14.6, 1.4], ['can', -12.9, 2.7], ['cup', -11.2, 5.8], ['pizza', -8.6, 1.7],
      ['bottle', -7.9, 5.2], ['glass', -5.3, 4.2], ['chips', -4.4, 1.5], ['bag', -1.3, 5.8],
      ['paper', -1.4, 3.2], ['can', 1.6, 5], ['cup', 1.7, 0.2], ['bag', 1.6, -2.7],
      ['pizza', 4.5, 0.5], ['bottle', 5.1, -3.8], ['glass', 7.9, 0.4], ['paper', 5.2, 5.8],
      ['chips', 8.4, 4.5], ['bottle', 10.8, 5.8], ['can', 11.6, 1.4], ['bag', 14, 5.8],
    ],
  },
  hidingSpots: [[-12.1, 1.15], [-5.7, 5.85], [1.5, -4.9], [8.6, -3.2], [14.5, 1.15]],
};
