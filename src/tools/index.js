import { broom } from './broom.js';
import { mop } from './mop.js';
import { washer } from './washer.js';

/**
 * Outils du joueur, dans l'ordre des touches 1, 2, 3.
 * rate : alpha effacé par seconde sur une tache adaptée. slowRate : sur les autres.
 * particles : particules par seconde au contact, voir les sortes dans effects.js.
 * sound : bruit de l'outil, voir audio.js. Entendu au contact seulement, sauf avec `inAir`.
 * build(materials, random) : { group, … }. Avec `nozzle`, l'outil lance un jet ; avec `handle`, `fibers`
 * et `root`, sa tête se pose sur la surface visée et `stroke` la fait frotter.
 */
export const TOOLS = [
  washer,
  broom,
  mop,
];
