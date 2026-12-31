import * as THREE from 'three';
import { label, printed } from './kit.js';
import { VAN } from './plan.js';
import { ContractBoard } from './signs.js';
import { SLID_DOOR } from './van.js';

const WIDTH = 1.42;
const HEIGHT = WIDTH / 1.4;

/** Le tableau des contrats, sur la porte ouverte du van. Chaque feuille se vise séparément. */
export class ContractDoor {
  /** `offers()` : les contrats à afficher, voir offers.js. `accept(id)` : lance un contrat. */
  constructor(van, offers, accept) {
    this.offers = offers;
    this.list = offers();
    this.board = new ContractBoard(this.list.length);
    const { image, texture } = this.board;
    const mesh = new THREE.Mesh(
      label(WIDTH, HEIGHT, { x: 0, y: 0, ...image }, image),
      printed(texture),
    );
    const y = SLID_DOOR.y + 0.12;
    const z = SLID_DOOR.z - 0.033;
    mesh.position.set(SLID_DOOR.x, y, z);
    mesh.rotation.y = Math.PI;
    van.add(mesh);

    this.stations = this.list.map((_, i) => {
      const sheet = this.board.sheet(i);
      const scale = WIDTH / image.width;
      // Vu depuis le trottoir, +X est à gauche.
      const x = VAN.x + SLID_DOOR.x + WIDTH / 2 - (sheet.x + sheet.width / 2) * scale;
      const center = new THREE.Vector3(x, y + HEIGHT / 2 - (sheet.y + sheet.height / 2) * scale, VAN.z + z);
      return {
        indoor: false,
        box: new THREE.Box3().setFromCenterAndSize(center, new THREE.Vector3(sheet.width * scale, sheet.height * scale, 0.06)),
        describe: () => {
          const { title, client, message, details, open, missing } = this.list[i];
          return {
            title: `${title}, pour ${client}`,
            text: message,
            detail: details,
            action: open ? 'E : accepter ce contrat' : missing,
            blocked: !open,
          };
        },
        act: () => {
          if (this.list[i].open) accept(this.list[i].id);
        },
      };
    });
  }

  refresh() {
    this.list = this.offers();
    this.board.draw(this.list);
  }
}
