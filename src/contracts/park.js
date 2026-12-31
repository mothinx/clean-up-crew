import { floor, onObelisk, onPavilion, onTagWall } from '../places/park/plan.js';
import { tag } from '../places/placement.js';
import { fewTrips, stainsFirst } from '../tips/rules.js';
import { completed } from './requirements.js';

/** Dans le parc : des pigeons, des pique-niqueurs et un mur très décoré. */
export const park = {
  id: 'parc',
  place: 'parc',
  title: 'Les pigeons du parc',
  difficulty: 'Moyen',
  client: 'Gaston, jardinier du parc',
  message: 'Les pigeons ont pris le kiosque, et les pique-niqueurs tout le reste. J’ai ratissé trois jours avant de vous appeler.',
  thanks: 'On revoit enfin les allées ! Les pigeons boudent sur le toit, c’est bon signe.',
  visits: [{
    message: 'Les pigeons sont revenus avec des amis. Je crois qu’ils ont compris que vous nettoyez bien.',
    thanks: 'J’ai planté des tulipes pour fêter ça. Les pigeons les surveillent. Moi, je surveille les pigeons.',
  }],
  wishes: [
    { text: 'Nettoyer toutes les fientes avant les autres taches', tip: 35, granted: stainsFirst('droppings') },
    { text: 'Vider le sac 5 fois au plus', tip: 25, granted: fewTrips(5) },
  ],
  bonus: 150,
  requires: [completed('facile')],
  tasks: {
    stains: [
      // Mur du terrain de pétanque
      onTagWall('graffiti', 'north', -2.2, 1.25, 2.2, tag('ZAZOU', 226, 150, 36)),
      onTagWall('poster', 'north', 2.3, 1.2, 2),
      onTagWall('graffiti', 'south', 0.05, 1.25, 2.2, tag('BEURK', 38, 128, 190)),
      // Maison du gardien, toilettes et obélisque
      onPavilion('cobweb', 'keeper', 'west', -2.2, 1.9, 1.6),
      onPavilion('moss', 'keeper', 'north', 0, 1.3, 2.2),
      onPavilion('graffiti', 'keeper', 'south', 0, 1.4, 2.2, tag('OUPS', 206, 52, 120)),
      onPavilion('droppings', 'toilets', 'south', 1.6, 1.5, 1.6),
      onPavilion('moss', 'toilets', 'east', 0, 1.2, 2),
      onObelisk('droppings', 'south', 0.8, 1.2),
      // Kiosque et place de la fontaine
      floor('droppings', -9.2, -8.2, 2.4),
      floor('droppings', 4.5, -1, 2.2),
      floor('droppings', -4.6, 2, 2.2),
      floor('gum', 1.1, 4.7, 2),
      floor('gum', -1.4, -4.4, 2),
      floor('dust', 4.4, 3.1, 2.2),
      floor('mud', -4.4, -1.6, 2.2),
      // Allées
      floor('mud', -20.5, 0, 2.6),
      floor('dust', -12.5, 0, 2.6),
      floor('dust', 12, 0, 2.6),
      floor('mud', 0, 10.8, 2.4),
      floor('dust', 0, -10.6, 2.2),
      floor('dust', -17, 10, 2.2),
      floor('mud', 17, -9, 2.2),
      floor('dust', -8, 14, 2.2),
      floor('gum', 10, -14, 2.2),
      floor('mud', 17, 10.4, 2.2),
      // Terrain de pétanque et aire de jeux
      floor('shards', 9.4, 8, 2.2),
      floor('shards', 11.6, -9, 1.8),
    ],
    litter: [
      // Autour des tables et des bancs
      ['pizza', -7.8, 8.1], ['can', -10.9, 9.6], ['cup', -10, 12.6], ['bottle', -7, 12.2], ['paper', -11.4, 7.4],
      ['chips', -8.4, 3], ['paper', -14, -3.2], ['cup', 11.4, -3], ['can', 1.4, 7], ['chips', 4, -14.8],
      // Pelouses, kiosque et jeux
      ['bag', -20.4, 11.6], ['glass', -10.6, -6.6], ['can', -7.6, -9.8], ['cup', 14.4, -10.4], ['bottle', 8, -8.4],
      ['glass', 13.6, 9.6], ['bottle', 8.6, 14.8], ['bag', 20.4, 9.6], ['pizza', -4.4, 16.4], ['paper', 5.2, 16.8],
      ['can', 20.6, -13], ['bag', -19, -10.6], ['chips', 2.4, -17.6],
    ],
  },
  hidingSpots: [[0, -19.2], [25.2, 1.8], [8, 13], [-22, -20.2], [14.6, -11.9], [-23.3, 15.2]],
};
