/**
 * Upgrades en vente. Une entrée = une section du magasin ; ajouter un upgrade = ajouter une entrée.
 * Ce fichier n'importe rien, pour servir au magasin, au van, aux contrats et aux tests.
 *
 * id : clé du niveau possédé dans la progression, à ne jamais renommer. tool : id de l'outil amélioré
 * (tools/index.js), ou null. name : 21 caractères au plus, pour l'enseigne du rayon.
 * levels : dans l'ordre d'achat. Sans rien acheter, le joueur est au niveau 0 ; levels[0] donne le niveau 1.
 *   price : prix de ce niveau seul.
 *   effect : effet total à ce niveau, pas en plus du précédent. Pour un outil, multiplicateurs de vitesse
 *   (rate), de largeur (radius) et de portée (reach). Pour le sac, nombre de détritus (capacity).
 */
export const UPGRADES = [
  {
    id: 'washer',
    tool: 'washer',
    name: 'Haute pression',
    description: 'Pour la mousse et les graffitis, sur les murs et de loin.',
    levels: [
      { name: 'Buse large', description: 'Un jet plus large. Vient à bout de la mousse et des graffitis tenaces.', price: 120, effect: { rate: 1.4, radius: 1.35, reach: 1.15 } },
      { name: 'Pompe renforcée', description: 'Deux fois plus rapide. Décolle les saletés très tenaces.', price: 300, effect: { rate: 2, radius: 1.65, reach: 1.3 } },
      { name: 'Turbo 300 bars', description: 'Un mur entier en quelques passages, même de loin.', price: 700, effect: { rate: 3, radius: 2, reach: 1.6 } },
    ],
  },
  {
    id: 'broom',
    tool: 'broom',
    name: 'Balai',
    description: 'Pour la poussière et les feuilles, au sol.',
    levels: [
      { name: 'Poils durs', description: 'Une brosse plus large. Décolle les feuilles tenaces.', price: 90, effect: { rate: 1.4, radius: 1.3, reach: 1.1 } },
      { name: 'Balai de cantonnier', description: 'Deux fois plus rapide. Décolle les saletés très tenaces.', price: 240, effect: { rate: 2, radius: 1.55, reach: 1.2 } },
      { name: 'Balai géant', description: 'Le trottoir propre en un aller-retour.', price: 560, effect: { rate: 3, radius: 1.8, reach: 1.3 } },
    ],
  },
  {
    id: 'mop',
    tool: 'mop',
    name: 'Serpillière',
    description: 'Pour la boue, au sol.',
    levels: [
      { name: 'Franges microfibre', description: 'Une tête plus large. Dissout la boue tenace.', price: 90, effect: { rate: 1.4, radius: 1.3, reach: 1.1 } },
      { name: 'Savon noir', description: 'Deux fois plus rapide. Dissout les saletés très tenaces.', price: 240, effect: { rate: 2, radius: 1.55, reach: 1.2 } },
      { name: 'Serpillière géante', description: 'Une flaque de boue disparaît en un geste.', price: 560, effect: { rate: 3, radius: 1.8, reach: 1.3 } },
    ],
  },
  {
    id: 'bag',
    tool: null,
    name: 'Sac à détritus',
    description: 'Pour porter plus de détritus avant de les jeter.',
    levels: [
      { name: 'Sac de 8', description: 'Porte 8 détritus au lieu de 5.', price: 60, effect: { capacity: 8 } },
      { name: 'Sac de 12', description: 'Porte 12 détritus : moins d’allers-retours.', price: 150, effect: { capacity: 12 } },
      { name: 'Sac de 20', description: 'Porte 20 détritus : tout un quartier en une tournée.', price: 350, effect: { capacity: 20 } },
    ],
  },
];

const EFFECTS = {
  rate: (value) => `Vitesse +${percent(value)}`,
  radius: (value) => `largeur +${percent(value)}`,
  reach: (value) => `portée +${percent(value)}`,
  capacity: (value) => `${value} détritus dans le sac`,
};
const percent = (value) => `${Math.round((value - 1) * 100)}\u00a0%`;

/** L'effet d'un niveau en quelques mots, par rapport au matériel de départ : « Vitesse +40 %, largeur +35 %… ». */
export const effectText = ({ effect }) => Object.entries(effect).map(([key, value]) => EFFECTS[key](value)).join(', ');
