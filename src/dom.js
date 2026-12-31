/** Crée un élément de page. Un texte passé en enfant n'est jamais lu comme du HTML. */
export function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

/** Texte entre guillemets, qui ne s'en séparent jamais à la ligne. */
export const quote = (text) => `«\u00a0${text}\u00a0»`;

export const euros = (amount) => `${amount.toLocaleString('fr-FR')}\u00a0€`;
