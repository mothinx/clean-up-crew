import { cobweb } from './cobweb.js';
import { droppings } from './droppings.js';
import { dust } from './dust.js';
import { graffiti } from './graffiti.js';
import { gum } from './gum.js';
import { moss } from './moss.js';
import { mud } from './mud.js';
import { oil } from './oil.js';
import { poster } from './poster.js';
import { shards } from './shards.js';

/**
 * Sortes de taches, un fichier chacune. La clé est le `type` écrit dans les contrats.
 * name : affiché au joueur. toughName : quand la tache est tenace, voir upgrades/toughStains.js.
 * tool : id de l'outil le plus efficace. Les autres marchent aussi, mais lentement.
 * bump : force du relief. La paie est dans balance.js.
 * paint(layers, random, tag) : remplit les quatre calques de l'image, de SIZE × SIZE, avec les outils de brushes.js :
 *   color  : couleur et opacité (RGBA), à écrire avec setColor
 *   height : relief, de 0 (surface) à 1, qui devient une carte de normales
 *   resist : 0 = part en premier au nettoyage, 1 = part en dernier
 *   rough  : rugosité, de 0 (mouillé, brillant) à 1 (mat)
 */
export const STAIN_TYPES = {
  // Au mur
  moss,
  graffiti,
  poster,
  cobweb,
  // Au sol
  dust,
  mud,
  oil,
  gum,
  shards,
  // Au mur ou au sol
  droppings,
};
