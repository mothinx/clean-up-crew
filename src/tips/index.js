/**
 * Pourboires : les petites demandes d'un client, champ facultatif `wishes` d'un contrat.
 * Une demande : { text, tip, granted }. text : la demande, à l'infinitif, pour la liste affichée au joueur.
 * tip : pourboire en euros entiers. granted : une règle de rules.js.
 * Une demande oubliée ne coûte rien : la paie annoncée est toujours versée en entier.
 */
export const grantedWishes = ({ wishes = [] }, log) => wishes.filter(({ granted }) => granted(log));

/** Tout ce que les demandes d'un contrat peuvent rapporter en plus de sa paie. */
export const possibleTips = ({ wishes = [] }) => wishes.reduce((sum, { tip }) => sum + tip, 0);
