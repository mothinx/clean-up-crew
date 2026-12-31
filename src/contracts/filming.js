import { stainsLast, taskFirst } from '../tips/rules.js';
import { floor, onFront, onOuterWall, onSide, tag } from './placement.js';
import { completed } from './requirements.js';

/** Surtout des murs : le nettoyeur haute pression travaille dans tout le quartier. */
export const filming = {
  id: 'tournage',
  title: 'Silence, on nettoie !',
  difficulty: 'Moyen',
  client: 'Nour, réalisatrice',
  message: 'Je tourne une comédie romantique ici demain. Le scénario dit « rue charmante ». Il ne dit pas « BEURK » sur trois mètres.',
  thanks: 'C’est la première fois que je pleure devant un trottoir. Vous serez au générique !',
  visits: [{
    message: 'On refait la scène du baiser. L’équipe des décors a été un peu trop réaliste. Vous revenez ?',
    thanks: 'Coupez ! Elle est parfaite. La rue aussi.',
  }],
  wishes: [
    { text: 'Garder les graffitis pour la fin', tip: 45, granted: stainsLast('graffiti') },
    { text: 'Jeter tous les détritus avant de nettoyer une tache', tip: 35, granted: taskFirst('litter') },
  ],
  bonus: 198,
  requires: [completed('moyen')],
  tasks: {
    stains: [
      onFront('graffiti', 'north', -12.68, 1.35, 1.6, tag('COUPEZ', 206, 52, 120)),
      onFront('graffiti', 'south', -1.32, 1.4, 1.6, tag('NUL', 38, 128, 190)),
      onFront('graffiti', 'south', -15.32, 1.4, 1.6, tag('ACNE', 70, 160, 90)),
      onSide('graffiti', 0, 'west', 1.6, -11.6, 2.6, tag('BEURK', 226, 150, 36)),
      onSide('graffiti', 14, 'west', 1.5, -10.6, 2.4, tag('POUAH', 128, 84, 190)),
      onOuterWall('graffiti', 'east', 1.2, 1.5, 2.8, tag('SCENE', 206, 52, 120)),
      onOuterWall('graffiti', 'west', 1, 1.5, 2.8, tag('CLAP', 38, 128, 190)),
      onSide('moss', -14, 'east', 1.4, 11, 2.2),
      onSide('moss', 0, 'east', 1.3, 11.4, 2.4),
      onFront('moss', 'north', 3.2, 1.0, 1.9),
      onOuterWall('moss', 'north', -7, 1.4, 2.4),
      floor('dust', -15, 1.6, 2.4),
      floor('dust', -5, -1.8, 2.4),
      floor('dust', 5.5, 1.8, 2.4),
      floor('dust', 15.5, -1.6, 2.4),
      floor('mud', -9.5, 1.8, 2.4),
      floor('mud', 0.5, -1.8, 2.4),
      floor('mud', 10.5, 1.4, 2.4),
    ],
    litter: [
      ['cup', -17.6, -1.2], ['cup', -12.2, 2.8], ['pizza', -11.6, -5.4], ['bag', -19.8, 9.6],
      ['paper', -5.8, 1.1], ['glass', -5.6, -8.6], ['cup', -3.2, 3.2], ['paper', 2.6, -3.1],
      ['bag', -8.2, 16.9], ['chips', 3.4, 5.6], ['can', 7.6, -2.2], ['paper', 6.4, -9.2],
      ['cup', 13.2, 3.1], ['pizza', 17.2, -5.6], ['bag', 20.6, 8.8], ['bottle', 20.4, -1.8],
    ],
  },
};
