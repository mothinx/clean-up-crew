import { floor, onWall } from '../places/gasStation/placement.js';
import { tag, tough } from '../places/placement.js';
import { fewTrips, stainsFirst } from '../tips/rules.js';
import { completed } from './requirements.js';

/** De l'huile autour des pompes, et des taches tenaces dans le lavage auto. */
export const gasStation = {
  id: 'station',
  place: 'station',
  title: 'Le plein de propre',
  difficulty: 'Moyen',
  client: 'Karim, gérant de la station',
  message: 'Le siège m’envoie un inspecteur demain, et même mon lavage auto est sale. Avouez que c’est un comble.',
  thanks: 'L’inspecteur a demandé si la station était neuve. Elle a trente ans ! Votre prochain café est pour moi.',
  visits: [{
    message: 'L’inspecteur revient, il a adoré. Entre-temps, un camion a perdu son huile, et moi mon calme.',
    thanks: 'Il a pris des photos pour les autres stations. Vous êtes un modèle national, félicitations !',
  }],
  wishes: [
    { text: 'Nettoyer toutes les flaques d’huile avant les autres taches', tip: 40, granted: stainsFirst('oil') },
    { text: 'Vider le sac 6 fois au plus', tip: 30, granted: fewTrips(6) },
  ],
  bonus: 160,
  requires: [completed('moyen')],
  tasks: {
    stains: [
      // Boutique
      onWall('graffiti', 'shopFront', 1.55, 1.5, 2.2, tag('NUL', 206, 52, 120)),
      onWall('poster', 'shopEast', -12, 1.5, 2.4),
      onWall('moss', 'shopWest', -11.8, 1.4, 2.4),
      floor('gum', -4.6, -6.7, 2.1),
      floor('dust', 6, -9.6, 2.6),
      // Pompes
      floor('oil', -6.3, 0, 2.4),
      floor('oil', -1.6, 0.1, 2.4),
      floor('oil', -7.4, 4.5, 2.2),
      floor('droppings', 0.6, 4.4, 2.2),
      floor('oil', -9.4, -5, 2.4),
      floor('gum', 0.4, -5, 2.2),
      // Lavage auto
      tough(1, onWall('moss', 'washInsideWest', -8, 1.5, 2.6)),
      tough(1, onWall('moss', 'washInsideEast', -8, 1.5, 2.6)),
      onWall('cobweb', 'washBack', 12.5, 1.6, 2.4),
      tough(1, floor('mud', 12.5, -8.4, 2.8)),
      onWall('graffiti', 'washWest', -12, 1.5, 2.6, tag('SALE', 226, 150, 36)),
      onWall('moss', 'washEast', -12, 1.4, 2.4),
      floor('dust', 18, -11.6, 2.4),
      // Parking, trottoirs et route
      floor('oil', -17, -4.5, 2),
      floor('dust', -15.4, 3, 2.4),
      floor('shards', 13.4, 2.4, 2.4),
      floor('mud', 8, 9, 2.4),
      floor('dust', -10.6, 13, 2.4),
      onWall('graffiti', 'south', -4, 1.5, 2.8, tag('POUAH', 38, 128, 190)),
      onWall('poster', 'south', 13, 1.5, 2.4),
      onWall('moss', 'west', 9, 1.4, 2.4),
    ],
    litter: [
      ['cup', -9.4, -1], ['can', -4, 0.6], ['paper', 1.4, -0.6], ['chips', -11.6, -7.4],
      ['pizza', -6.8, -7.6], ['bottle', 1.2, -8.2], ['cup', 4.4, -6.4], ['glass', 8.2, -12.6],
      ['bag', 3.6, -13.8], ['bag', -14.2, -12.4], ['can', -19, -10.4], ['paper', -14.6, -5.8],
      ['bottle', -18.6, 5], ['chips', -6.6, 7.4], ['cup', 3.4, 7.2], ['can', 6.4, 3.6],
      ['glass', 13.6, 7], ['paper', 11.2, -3.2], ['bottle', 10.4, -6.2], ['can', 14.8, -10],
      ['chips', 17.4, -7.4], ['bag', 18.8, -14], ['cup', 18.6, 6.8], ['glass', -17.6, 13.6],
      ['pizza', 3.2, 10.4], ['bottle', 17.6, 12.8],
    ],
  },
  hidingSpots: [[10, -14], [-18.8, -8.6], [-16.7, -14.3], [16.3, 7.2], [17, -13.6], [8.35, -14.2]],
};
