import { LITTER_TYPES } from './litter.js';
import { TOOLS } from './tools/index.js';
import { obstacleText } from './upgrades/toughStains.js';

const $ = (id) => document.getElementById(id);

export function formatTime(seconds) {
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  return minutes ? `${minutes}\u00a0min\u00a0${String(total % 60).padStart(2, '0')}\u00a0s` : `${total}\u00a0s`;
}

// N'écrit dans la page que si la valeur change : ces méthodes sont appelées à chaque frame.
function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

export class Hud {
  /** `onButton` : bouton principal d'un menu. `onQuit` : quitter le contrat, depuis la pause. */
  constructor({ onButton, onQuit }) {
    this.items = TOOLS.map(({ short }, index) => {
      const item = document.createElement('li');
      const key = document.createElement('b');
      key.textContent = index + 1;
      item.append(key, short);
      $('tools').append(item);
      return item;
    });
    $('play').addEventListener('click', onButton);
    $('quit').addEventListener('click', onQuit);
  }

  setTool(index) {
    this.items.forEach((item, i) => item.classList.toggle('active', i === index));
  }

  setProgress(left, total) {
    $('progress').hidden = total === 0;
    if (total === 0) return;
    setText($('remaining'), `${left} / ${total}`);
    $('bar-fill').style.width = `${(1 - left / total) * 100}%`;
  }

  /** `blocked` : ce qui empêche de nettoyer la tache visée (upgrades/toughStains.js), ou null. */
  setHint(stain, tool, blocked) {
    const hint = $('hint');
    if (!stain) return setText(hint, '');
    if (blocked) {
      hint.className = 'blocked';
      return setText(hint, obstacleText(stain, blocked));
    }
    const best = TOOLS.findIndex(({ id }) => id === stain.type.tool);
    const good = stain.type.tool === tool.id;
    hint.className = good ? 'good' : 'slow';
    setText(hint, good ? stain.name : `${stain.name} : plus rapide avec ${best + 1} (${TOOLS[best].short})`);
  }

  /** Pourcentage nettoyé de la tache visée. Sans tache, le dernier chiffre reste affiché le temps du fondu. */
  setStainProgress(stain) {
    $('stain-progress').classList.toggle('visible', Boolean(stain));
    if (!stain) return;
    const percent = stain.cleanedPercent;
    setText($('stain-percent'), `Nettoyé à ${percent}\u00a0%`);
    $('stain-fill').style.width = `${percent}%`;
  }

  /** Flèche vers la tache la plus proche, pour ne pas chercher les dernières. */
  setFinder(target) {
    $('finder').hidden = !target;
    if (!target) return;
    $('finder-arrow').style.transform = `rotate(${target.angle}rad)`;
    setText($('finder-distance'), `Tache la plus proche : ${Math.round(target.distance)} m`);
  }

  /** Compteur de détritus, contenu du sac et flèche vers ce qui reste à faire. */
  setLitter({ left, total, bag, bagSize }, target) {
    $('litter').hidden = total === 0;
    if (total === 0) return;
    setText($('litter-remaining'), `${left} / ${total}`);
    $('litter-fill').style.width = `${(1 - left / total) * 100}%`;
    setText($('litter-bag'), `Sac : ${bag.length} / ${bagSize}`);
    $('litter-bag').classList.toggle('full', bag.length >= bagSize);
    $('litter-finder').hidden = !target;
    if (!target) return;
    $('litter-arrow').style.transform = `rotate(${target.angle}rad)`;
    setText($('litter-distance'), `${target.label} : ${Math.round(target.distance)} m`);
  }

  /** Ce que fait la touche E sur l'objet visé. */
  setAction(target, carried) {
    const messages = {
      pick: () => `E : ramasser (${LITTER_TYPES[target.item.type]})`,
      full: () => 'Sac plein : videz-le dans une zone de déchets',
      throw: () => `E : jeter ${carried} détritus`,
      find: () => 'E : ramasser cet objet rare',
      empty: () => 'Sac vide : ramassez des détritus avec E',
    };
    setText($('action'), target ? messages[target.action]() : '');
  }

  showGame() {
    $('hud').hidden = false;
    $('overlay').hidden = true;
    this.setError('');
  }

  /**
   * Affiche un menu. `button` : texte du bouton principal, absent sans lui. `content` : élément propre à ce menu.
   * `controls` : rappelle les touches. `quit` : propose de quitter le contrat.
   */
  showMenu({ title, text, button = '', content = '', controls = false, quit = false }) {
    setText($('overlay-title'), title);
    setText($('overlay-text'), text);
    $('overlay-content').replaceChildren(content);
    setText($('play'), button);
    $('play').hidden = !button;
    $('controls').hidden = !controls;
    $('quit').hidden = !quit;
    $('hud').hidden = true;
    $('overlay').hidden = false;
    $('overlay').scrollTop = 0;
  }

  setError(message) {
    setText($('overlay-error'), message);
  }
}
