import { BAG_SIZE, LITTER_TYPES } from './litter.js';
import { TOOLS } from './tools/index.js';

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
  constructor(onPlay) {
    this.items = TOOLS.map(({ short }, index) => {
      const item = document.createElement('li');
      const key = document.createElement('b');
      key.textContent = index + 1;
      item.append(key, short);
      $('tools').append(item);
      return item;
    });
    $('play').addEventListener('click', onPlay);
  }

  setTool(index) {
    this.items.forEach((item, i) => item.classList.toggle('active', i === index));
  }

  setProgress(left, total) {
    setText($('remaining'), `${left} / ${total}`);
    $('bar-fill').style.width = `${(1 - left / total) * 100}%`;
  }

  setHint(stain, tool) {
    const hint = $('hint');
    if (!stain) return setText(hint, '');
    const best = TOOLS.findIndex(({ id }) => id === stain.type.tool);
    const good = TOOLS[best] === tool;
    hint.className = good ? 'good' : 'slow';
    setText(hint, good ? stain.type.name : `${stain.type.name} : plus rapide avec ${best + 1} (${TOOLS[best].short})`);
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
  setLitter({ left, total, bag }, target) {
    setText($('litter-remaining'), `${left} / ${total}`);
    $('litter-fill').style.width = `${(1 - left / total) * 100}%`;
    setText($('litter-bag'), `Sac : ${bag.length} / ${BAG_SIZE}`);
    $('litter-bag').classList.toggle('full', bag.length === BAG_SIZE);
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
      empty: () => 'Sac vide : ramassez des détritus avec E',
    };
    setText($('action'), target ? messages[target.action]() : '');
  }

  showGame() {
    $('hud').hidden = false;
    $('overlay').hidden = true;
    this.setError('');
  }

  showPause() {
    this.#showOverlay('Pause', 'Il reste du nettoyage à faire.', 'Reprendre', true);
  }

  showVictory(seconds, total, litter) {
    this.#showOverlay('Quartier nettoyé !', `Bravo, vous avez nettoyé les ${total} taches et jeté les ${litter} détritus en ${formatTime(seconds)}.`, 'Rejouer', false);
  }

  setError(message) {
    setText($('overlay-error'), message);
  }

  #showOverlay(title, text, button, controls) {
    setText($('overlay-title'), title);
    setText($('overlay-text'), text);
    setText($('play'), button);
    $('controls').hidden = !controls;
    $('overlay').hidden = false;
  }
}
