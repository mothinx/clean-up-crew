import * as THREE from 'three';
import { quote } from '../dom.js';
import { label, printed } from './kit.js';
import { VAN } from './plan.js';
import { ContractBoard } from './signs.js';
import { SLID_DOOR } from './van.js';

const WIDTH = 1.42;
const HEIGHT = WIDTH / 1.4;
const Y = SLID_DOOR.y + 0.12;
const Z = SLID_DOOR.z - 0.033;

/** Le tableau des contrats, sur la porte ouverte du van. Chaque feuille se vise séparément. */
export class ContractDoor {
  #page = 0;

  /** `getOffers()` : les contrats à afficher, voir offers.js. `accept(contract)` : le joueur en choisit un. */
  constructor(van, getOffers, accept) {
    this.getOffers = getOffers;
    this.offers = getOffers();
    this.board = new ContractBoard(this.offers.length);
    const { board } = this;
    const mesh = new THREE.Mesh(label(WIDTH, HEIGHT, { x: 0, y: 0, ...board.image }, board.image), printed(board.texture));
    mesh.position.set(SLID_DOOR.x, Y, Z);
    mesh.rotation.y = Math.PI;
    van.add(mesh);

    const offerAt = (slot) => this.offers[this.#page * board.slots + slot];
    this.stations = Array.from({ length: board.slots }, (_, slot) => ({
      indoor: false,
      box: this.#box(board.sheet(slot)),
      describe: () => describeOffer(offerAt(slot)),
      act: () => {
        const offer = offerAt(slot);
        if (offer?.open) accept(offer.contract);
      },
    }));
    if (board.pages > 1) {
      this.stations.push({
        indoor: false,
        box: this.#box(board.corner),
        describe: () => ({ title: 'Autres contrats', action: 'E : tourner la page' }),
        act: () => {
          this.#page = (this.#page + 1) % board.pages;
          this.refresh();
        },
      });
    }
  }

  /** Volume visé pour un rectangle du tableau, donné en pixels. */
  #box({ x, y, width, height }) {
    const scale = WIDTH / this.board.image.width;
    // Vu depuis le trottoir, +X est à gauche.
    const center = new THREE.Vector3(
      VAN.x + SLID_DOOR.x + WIDTH / 2 - (x + width / 2) * scale,
      Y + HEIGHT / 2 - (y + height / 2) * scale,
      VAN.z + Z,
    );
    return new THREE.Box3().setFromCenterAndSize(center, new THREE.Vector3(width * scale, height * scale, 0.06));
  }

  refresh() {
    this.offers = this.getOffers();
    this.board.draw(this.offers, this.#page);
  }
}

function describeOffer(offer) {
  if (!offer) return null;
  const { title, client, message, work, wishes, warning, open, condition } = offer;
  return {
    title: `${title} (${client})`,
    text: quote(message),
    detail: work,
    wishes,
    warning,
    action: open ? 'E : accepter ce contrat' : condition,
    blocked: !open,
  };
}
