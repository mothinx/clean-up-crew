import { STAIN_TYPES } from '../stains.js';

/** Paie par détritus jeté, en euros. Celle d'une tache est dans STAIN_TYPES. */
export const LITTER_PAY = 2;

/** Tout ce qu'un contrat rapporte, prime comprise. */
export const contractPay = ({ stains, litter, bonus }) =>
  stains.reduce((sum, { type }) => sum + STAIN_TYPES[type].pay, 0) + litter.length * LITTER_PAY + bonus;
