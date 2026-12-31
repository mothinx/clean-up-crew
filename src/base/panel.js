import './panel.css';

/** Fiche affichée quand on regarde un rayon ou un contrat. */
export class Panel {
  #shown = '';

  constructor() {
    this.hud = document.getElementById('hud');
    this.root = document.createElement('div');
    this.root.id = 'base-panel';
    this.root.hidden = true;
    this.parts = Object.fromEntries([['title', 'h2'], ['text', 'p'], ['detail', 'p'], ['wishes', 'p'], ['warning', 'p'], ['action', 'p']].map(([name, tag]) => {
      const element = document.createElement(tag);
      element.className = name;
      this.root.append(element);
      return [name, element];
    }));
    this.goal = document.createElement('div');
    this.goal.id = 'base-goal';
    this.goal.textContent = 'Choisissez un contrat sur la porte du van, ou entrez dans le magasin.';
    this.hud.append(this.goal, this.root);
  }

  /** Montre ou cache tout ce qui est propre à la base. */
  setVisible(visible) {
    this.hud.classList.toggle('at-base', visible);
    this.goal.hidden = !visible;
    if (!visible) this.show(null);
  }

  /** `card` : { title, text, detail, wishes, warning, action, blocked }, ou null. Appelé à chaque frame : n'écrit que ce qui change. */
  show(card) {
    const key = card ? JSON.stringify(card) : '';
    if (key === this.#shown) return;
    this.#shown = key;
    this.root.hidden = !card;
    if (!card) return;
    for (const [name, element] of Object.entries(this.parts)) {
      element.textContent = card[name] ?? '';
      element.hidden = !card[name];
    }
    this.parts.action.classList.toggle('blocked', Boolean(card.blocked));
  }
}
