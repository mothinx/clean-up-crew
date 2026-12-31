import * as THREE from 'three';
import { euros } from '../dom.js';
import { UPGRADES, effectText } from '../upgrades/catalogue.js';
import { levelOf } from '../upgrades/equipment.js';
import { label, printed } from './kit.js';
import { SECTION, SHOP, sectionCenter } from './plan.js';
import { SHELF, sectionMatrix } from './shop.js';
import { SectionSign } from './signs.js';

/** Ce que dit la fiche d'un rayon, selon le niveau possédé et l'argent disponible. */
export function describeUpgrade(upgrade, level, money) {
  const next = upgrade.levels[level];
  const title = `${upgrade.name}, niveau ${level} sur ${upgrade.levels.length}`;
  if (!next) return { title, text: 'Vous avez le meilleur modèle. Il est dans le van.', detail: effectText(upgrade.levels.at(-1)) };
  const missing = next.price - money;
  return {
    title,
    text: `${next.name} : ${next.description}`,
    detail: effectText(next),
    action: missing > 0 ? `${euros(next.price)} : il vous manque ${euros(missing)}` : `E : acheter pour ${euros(next.price)}`,
    blocked: missing > 0,
  };
}

/** Les rayons du magasin : un par upgrade, avec un exemplaire de chaque niveau. */
export class Sections {
  constructor(products, progress) {
    this.progress = progress;
    this.group = new THREE.Group();
    this.sections = UPGRADES.map((upgrade, i) => this.#build(products, upgrade, SHOP.sections[i]));
    this.stations = this.sections.map(({ station }) => station);
  }

  #build(products, upgrade, place) {
    const group = new THREE.Group();
    group.applyMatrix4(sectionMatrix(place));
    const sign = new SectionSign(upgrade.levels.length);
    const material = printed(sign.texture);
    const header = new THREE.Mesh(label(SECTION.width - 0.12, 0.4, SectionSign.header, sign.image), material);
    header.position.set(0, SECTION.height - 0.23, SECTION.depth - 0.045);
    group.add(header);

    const items = upgrade.levels.map((_, i) => {
      const step = SHELF.width / upgrade.levels.length;
      const x = (i - (upgrade.levels.length - 1) / 2) * step;
      const width = Math.min(0.72, step - 0.08);
      const cell = sign.card(i);
      const card = new THREE.Mesh(label(width, (width * cell.height) / cell.width, cell, sign.image), material);
      card.position.set(x, 1.93, 0.075);
      const product = products.create(upgrade.id, i + 1);
      product.position.set(x, SHELF.height, SHELF.z);
      group.add(card, product);
      return product;
    });
    this.group.add(group);

    const { x, z } = sectionCenter(place);
    const turned = place.angle !== 0;
    const size = new THREE.Vector3(turned ? SECTION.depth : SECTION.width, SECTION.height, turned ? SECTION.width : SECTION.depth);
    const station = {
      indoor: true,
      box: new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x, SECTION.height / 2, z), size),
      describe: () => describeUpgrade(upgrade, this.#level(upgrade), this.progress.money),
      act: () => this.#buy(upgrade),
    };
    return { upgrade, sign, items, station };
  }

  #level(upgrade) {
    return levelOf((id) => this.progress.upgradeLevel(id), upgrade);
  }

  #buy(upgrade) {
    const next = upgrade.levels[this.#level(upgrade)];
    if (next) this.progress.buyUpgrade(upgrade.id, next.price);
  }

  /** Un modèle acheté quitte le rayon : il est dans le van. */
  refresh() {
    for (const { upgrade, sign, items } of this.sections) {
      const level = this.#level(upgrade);
      sign.draw(upgrade, level);
      items.forEach((item, i) => { item.visible = i >= level; });
    }
  }
}
