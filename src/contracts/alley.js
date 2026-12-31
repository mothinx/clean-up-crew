import { floor, onFacade } from '../places/alley/placement.js';
import { tag } from './placement.js';
import { completed } from './requirements.js';

/** La ruelle derrière un restaurant : murs tagués, cour de livraison et sol encombré. */
export const alley = {
  id: 'ruelle',
  title: 'La ruelle de Chez Lulu',
  difficulty: 'Moyen',
  client: 'Lulu, restauratrice',
  message: 'Les livreurs refusent d’entrer et le chat aussi. L’inspecteur passe demain, et je préfère qu’il parle de ma tarte.',
  thanks: 'Le chat est revenu, les livreurs aussi. Il y a une part de tarte pour vous à la porte de service.',
  bonus: 150,
  requires: [completed('moyen')],
  tasks: {
    stains: [
      onFacade('graffiti', 'garage', -14.1, 1.45, 2.3, tag('CHAOS', 206, 52, 120)),
      onFacade('moss', 'flats', -13.4, 1.35, 2.3),
      onFacade('graffiti', 'flats', -7, 1.5, 2.4, tag('BOUH', 226, 150, 36)),
      onFacade('graffiti', 'workshop', -2.6, 1.5, 2.8, tag('RUELLE', 38, 128, 190)),
      onFacade('moss', 'yardWest', -4.7, 1.35, 2.3),
      onFacade('graffiti', 'yardEast', -5.8, 1.5, 2.3, tag('SOUPE', 128, 84, 190)),
      onFacade('graffiti', 'shop', 0.2, 1.5, 2.6, tag('PRUNE', 70, 160, 90)),
      onFacade('moss', 'depot', 7.7, 1.35, 2.3),
      onFacade('graffiti', 'depot', 12.9, 1.5, 2.3, tag('OUPS', 206, 52, 120)),
      onFacade('moss', 'bakery', 13.2, 1.35, 2.3),
      floor('dust', -12.6, 1.2, 2.3),
      floor('mud', -9.4, 0.3, 2.4),
      floor('dust', -6.2, -1.2, 2.2),
      floor('mud', -3, 0.9, 2.4),
      floor('dust', 0.3, -1.1, 2.3),
      floor('mud', 3.2, -0.4, 2.4),
      floor('dust', 6.6, 1.2, 2.3),
      floor('mud', 9.6, -0.8, 2.4),
      floor('dust', 12.2, 1, 2.3),
      floor('mud', 3.2, -7, 2.4),
      floor('dust', 6.2, -5, 2.5),
    ],
    litter: [
      ['bag', -14.6, -2.2], ['can', -12.9, -0.9], ['cup', -11.2, 2.3], ['pizza', -8.6, -1.9],
      ['bottle', -7.9, 1.6], ['glass', -5.3, 0.6], ['chips', -4.4, -2.1], ['bag', -1.3, 2.3],
      ['paper', -1.4, -0.4], ['can', 1.6, 1.4], ['cup', 1.7, -3.4], ['bag', 1.6, -6.3],
      ['pizza', 4.5, -3.1], ['bottle', 5.1, -7.4], ['glass', 7.9, -3.2], ['paper', 5.2, 2.2],
      ['chips', 8.4, 0.9], ['bottle', 10.8, 2.2], ['can', 11.6, -2.2], ['bag', 14, 2.2],
    ],
  },
};
