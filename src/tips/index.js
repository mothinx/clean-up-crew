/**
 * Pourboires : les petites demandes d'un client, champ facultatif `wishes` d'un contrat.
 * Une demande : { text, tip, granted }. text : la demande, à l'infinitif, montrée au joueur.
 * tip : pourboire, en euros entiers. granted : une règle de rules.js.
 * Une demande oubliée ne coûte rien : la paie annoncée est toujours versée en entier.
 */
export const tips = ({ contract: { wishes = [] }, log }) =>
  wishes.filter(({ granted }) => granted(log)).map(({ text, tip }) => ({ label: `♥ Pourboire : ${text}`, amount: tip }));
