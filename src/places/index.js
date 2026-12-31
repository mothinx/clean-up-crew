import { alleyPlace } from './alley/index.js';
import { gasStation } from './gasStation/index.js';
import { neighbourhood } from './neighbourhood.js';
import { park } from './park/index.js';

/**
 * Lieux où un contrat peut se passer. Un contrat nomme le sien avec `place: id`, ou rien pour le premier.
 * id : à ne jamais changer. name : affiché au joueur.
 * start : départ du joueur { x, z, yaw }. bounds : { halfLength, halfWidth }, la partie accessible autour de (0, 0).
 * wasteZones : zones de déchets [{ x, z, angle }], voir ../wasteZones.js. groundHeight(x, z) : hauteur du sol.
 * walks (facultatif) : une promenade [[x, z], ...] par habitant, dans l'ordre où ils ressortent quand le lieu est nettoyé.
 *   Le premier point est caché, derrière une porte par exemple : l'habitant en sort et y revient.
 * shape() : { targets, colliders }, les formes que visent les outils (géométries simples) et les obstacles.
 *   Sans texture ni page web : `npm test` s'en sert pour vérifier les contrats.
 * build(scene, { anisotropy, materials }) : ajoute le décor et renvoie { meshes, colliders }. Appelée une seule fois,
 *   à la première visite. Le ciel, le soleil (objet nommé `sun`), le brouillard et la ville au loin sont déjà dans
 *   `scene`, et peuvent y être modifiés. `materials` : { street, houses }, les matières du quartier à réutiliser.
 */
export const PLACES = [
  neighbourhood,
  alleyPlace,
  park,
  gasStation,
];

export function placeOf({ place = PLACES[0].id }) {
  const found = PLACES.find(({ id }) => id === place);
  if (!found) throw new Error(`Lieu inconnu : ${place}`);
  return found;
}
