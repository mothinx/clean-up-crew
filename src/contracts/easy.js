import { floor, onFront, onOuterWall, onSide, tag } from './placement.js';

/** Surtout balai et serpillière, dans la moitié ouest du quartier. */
export const easy = {
  id: 'facile',
  title: 'Le trottoir de Mme Perrin',
  difficulty: 'Facile',
  client: 'Mme Perrin, retraitée',
  message: 'Ma petite-fille arrive ce soir et je n’ose plus ouvrir les volets. Commencez par les feuilles, le reste suivra !',
  thanks: 'Je vois enfin mon trottoir. Passez prendre un café quand vous voulez !',
  bonus: 50,
  requires: [],
  tasks: {
    stains: [
      onFront('graffiti', 'south', -15.32, 1.4, 1.6, tag('ZAZOU', 226, 150, 36)),
      onSide('moss', -14, 'east', 1.4, 11, 2.2),
      onSide('cobweb', 0, 'west', 1.4, 11, 2.2),
      onOuterWall('moss', 'west', 1, 1.4, 2.2),
      floor('dust', -18, -1.6, 2.4),
      floor('dust', -12.5, 5.2, 2.1),
      floor('dust', -5.5, -5.2, 2.1),
      floor('mud', -3, 2, 2.4),
      floor('dust', -16, 16.8, 2.2),
      floor('dust', -9, -1.8, 2.2),
      floor('gum', 3, -2, 2.4),
      floor('mud', -19.5, 5.2, 2.0),
      floor('mud', -14, 1.8, 2.4),
      floor('mud', -15.5, -5.2, 2.0),
      floor('mud', -8, 2.4, 2.4),
      floor('mud', -4.5, 5.2, 2.0),
    ],
    litter: [
      ['paper', -19.2, 2.6], ['can', -16.4, 3.4], ['cup', -11.2, -1.4],
      ['bottle', -9.6, -5.6], ['chips', -6.2, 0.4], ['glass', -20.8, 8.4],
      ['bag', -8.6, 9.4], ['pizza', -1.2, -2.6], ['paper', -20.4, -13.2],
      ['can', -8.4, -14.6], ['cup', 0.6, 4.6], ['bottle', -19.4, -5.2],
      ['chips', 4.2, 1.2], ['glass', 3.4, -5.4], ['can', -6.6, -9.4],
    ],
  },
  hidingSpots: [[-14, -17.4], [-23.2, 18.2], [-7, -11.8], [-7, 13.8], [-22.2, 12]],
};
