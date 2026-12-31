/**
 * Ce qu'un upgrade peut changer. Pour un nouvel effet, ajouter une ligne ici, puis lire la valeur dans le jeu
 * avec `equipment.stat(nom, base)`, ou dans l'outil rendu par `equipment.tool(id)` si l'upgrade a un `tool`.
 *
 * apply(base, value) : la nouvelle valeur. text(value) : l'effet en quelques mots pour le magasin ;
 * absent, l'effet n'est pas affiché.
 */
const multiply = (base, value) => base * value;
const best = (base, value) => Math.max(base, value);
const percent = (value) => `${value < 1 ? '−' : '+'}${Math.round(Math.abs(value - 1) * 100)}\u00a0%`;

export const EFFECTS = {
  // Outils
  rate: { apply: multiply, text: (value) => `vitesse ${percent(value)}` },
  radius: { apply: multiply, text: (value) => `largeur ${percent(value)}` },
  reach: { apply: multiply, text: (value) => `portée ${percent(value)}` },
  power: { apply: best }, // Vient à bout des taches tenaces dont le `level` ne dépasse pas cette valeur.
  // Joueur
  bagSize: { apply: best, text: (value) => `${value} détritus dans le sac` },
};

/** L'effet d'un niveau par rapport au matériel de départ : « Vitesse +40 %, largeur +35 %… ». */
export function effectText({ effect }) {
  const text = Object.entries(effect).flatMap(([name, value]) => EFFECTS[name].text?.(value) ?? []).join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
