import './finds.css';
import { element } from '../dom.js';
import { FINDS } from './index.js';

/** Annonce, pendant la partie, de l'objet rare qui vient d'être ramassé. */
export function showFind({ icon, name, description }, isNew) {
  const banner = element('div', { className: 'find', role: 'status' },
    element('span', { className: 'icon' }, icon),
    element('div', {},
      element('small', {}, isNew ? 'Objet rare, ajouté à votre collection' : 'Objet rare, déjà dans votre collection'),
      element('strong', {}, name),
      element('em', {}, description),
    ),
  );
  // `animationcancel` : une pause cache l'affichage et interrompt l'animation.
  for (const event of ['animationend', 'animationcancel']) banner.addEventListener(event, () => banner.remove());
  document.getElementById('hud').append(banner);
}

/** La collection, pour les menus : les objets trouvés, et une case vide pour chacun des autres. */
export function createCollection(progress) {
  const found = FINDS.filter(({ id }) => progress.timesFound(id) > 0);
  return element('section', { id: 'collection' },
    element('h2', {}, `Objets rares : ${found.length} / ${FINDS.length}`),
    element('p', {}, 'Un objet rare est caché dans chaque contrat. Cherchez son reflet dans les coins et derrière les maisons.'),
    element('ul', {}, ...FINDS.map((find) => (found.includes(find)
      ? element('li', { title: find.description }, element('span', { className: 'icon' }, find.icon), find.name)
      : element('li', { className: 'missing' }, element('span', { className: 'icon' }, '?'), 'À trouver')))),
  );
}
