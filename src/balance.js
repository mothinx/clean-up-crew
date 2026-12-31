// Équilibrage : ce que rapporte chaque travail, en euros entiers. À ajuster ici sans toucher au reste.
// La prime de chaque contrat est dans son fichier (`bonus`, dans src/contracts/), le prix de chaque objet rare aussi
// (`reward`, dans src/finds/). Le prix des upgrades est avec leur effet, dans src/upgrades/catalogue.js.

/** Par tache nettoyée, selon sa sorte (STAIN_TYPES, dans stainTypes/). */
export const STAIN_PAY = {
  dust: 5,
  mud: 6,
  moss: 8,
  graffiti: 10,
  poster: 9,
  cobweb: 6,
  droppings: 8,
  oil: 9,
  gum: 7,
  shards: 7,
};

/** Par détritus jeté, selon sa sorte (LITTER_TYPES, dans litter.js). */
export const LITTER_PAY = {
  can: 2,
  bottle: 2,
  glass: 2,
  cup: 2,
  pizza: 2,
  paper: 2,
  chips: 2,
  bag: 2,
};

/** Pour un objet rare déjà dans la collection. Bas : refaire un contrat en boucle ne doit pas rapporter plus que nettoyer. */
export const DUPLICATE_FIND_PAY = 5;
