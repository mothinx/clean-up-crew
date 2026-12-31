export { effectText } from './effects.js';

/**
 * Upgrades en vente : prix, textes et effets, tout se règle ici. Une entrée = une section du magasin.
 * Pour un nouvel upgrade, ajouter une entrée ; pour un nouveau niveau, une ligne à `levels`.
 *
 * id : clé du niveau possédé dans la sauvegarde, à ne jamais renommer. name : 21 caractères au plus.
 * tool : id de l'outil amélioré (tools/index.js), ou null si l'effet porte sur le joueur.
 *   Plusieurs upgrades peuvent améliorer le même outil : leurs effets se combinent.
 * levels : dans l'ordre d'achat, autant qu'on veut. Sans rien acheter, le joueur est au niveau 0.
 *   price : prix de ce niveau seul.
 *   effect : effet total à ce niveau, pas en plus du précédent. Les effets possibles sont dans effects.js.
 * Les textes ne citent pas de chiffres : le magasin affiche ceux de `effect`, toujours à jour.
 */
export const UPGRADES = [
  {
    id: 'washer',
    tool: 'washer',
    name: 'Haute pression',
    description: 'Pour la mousse et les graffitis, sur les murs et de loin.',
    levels: [
      { name: 'Buse large', description: 'Un jet plus large. Vient à bout de la mousse et des graffitis tenaces.', price: 120, effect: { rate: 1.4, radius: 1.35, reach: 1.15, power: 1 } },
      { name: 'Pompe renforcée', description: 'Bien plus rapide. Décolle les saletés très tenaces.', price: 300, effect: { rate: 2, radius: 1.65, reach: 1.3, power: 2 } },
      { name: 'Turbo', description: 'Un mur entier en quelques passages, même de loin.', price: 700, effect: { rate: 3, radius: 2, reach: 1.6, power: 2 } },
    ],
  },
  {
    id: 'broom',
    tool: 'broom',
    name: 'Balai',
    description: 'Pour la poussière et les feuilles, au sol.',
    levels: [
      { name: 'Poils durs', description: 'Une brosse plus large. Décolle les feuilles tenaces.', price: 90, effect: { rate: 1.4, radius: 1.3, reach: 1.1, power: 1 } },
      { name: 'Balai de cantonnier', description: 'Bien plus rapide. Décolle les saletés très tenaces.', price: 240, effect: { rate: 2, radius: 1.55, reach: 1.2, power: 2 } },
      { name: 'Balai géant', description: 'Le trottoir propre en un aller-retour.', price: 560, effect: { rate: 3, radius: 1.8, reach: 1.3, power: 2 } },
    ],
  },
  {
    id: 'mop',
    tool: 'mop',
    name: 'Serpillière',
    description: 'Pour la boue, au sol.',
    levels: [
      { name: 'Franges microfibre', description: 'Une tête plus large. Dissout la boue tenace.', price: 90, effect: { rate: 1.4, radius: 1.3, reach: 1.1, power: 1 } },
      { name: 'Savon noir', description: 'Bien plus rapide. Dissout les saletés très tenaces.', price: 240, effect: { rate: 2, radius: 1.55, reach: 1.2, power: 2 } },
      { name: 'Serpillière géante', description: 'Une flaque de boue disparaît en un geste.', price: 560, effect: { rate: 3, radius: 1.8, reach: 1.3, power: 2 } },
    ],
  },
  {
    id: 'bag',
    tool: null,
    name: 'Sac à détritus',
    description: 'Pour porter plus de détritus avant de les jeter.',
    levels: [
      { name: 'Sac renforcé', description: 'Quelques détritus de plus à chaque tournée.', price: 60, effect: { bagSize: 8 } },
      { name: 'Grand sac', description: 'Beaucoup moins d’allers-retours.', price: 150, effect: { bagSize: 12 } },
      { name: 'Sac de chantier', description: 'Tout un quartier en une tournée.', price: 350, effect: { bagSize: 20 } },
    ],
  },
];
