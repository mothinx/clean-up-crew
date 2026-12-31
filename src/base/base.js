import * as THREE from 'three';
import { createHouses } from '../houses.js';
import { createStreet } from '../street.js';
import { STREET_LAYOUT } from '../world.js';
import { ContractDoor } from './contractDoor.js';
import { createBaseMaterials } from './materials.js';
import { createOffers } from './offers.js';
import { Panel } from './panel.js';
import { BASE_STREET, SHOP, START, VAN, baseColliders } from './plan.js';
import { Products } from './products/index.js';
import { Sections } from './sections.js';
import { createShop } from './shop.js';
import { aimAt } from './stations.js';
import { createVan } from './van.js';
import { VanGear } from './vanGear.js';

const PAVING = 2.27; // Mètres par répétition, comme sur le trottoir (street.js)

/** Même ciel et même brouillard que le quartier, avec une ombre plus précise sur ce lieu plus petit. */
function addLight(scene, city) {
  scene.background = city.background;
  scene.environment = city.environment;
  scene.environmentIntensity = city.environmentIntensity;
  scene.fog = city.fog.clone(); // Celui du quartier s'assombrit quand il est sale.
  scene.add(new THREE.HemisphereLight(0xdfe6ec, 0x6d6a64, 1.15));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.5);
  sun.position.set(12, 24, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 60 });
  sun.shadow.normalBias = 0.04;
  scene.add(sun);
  const lamp = (color, intensity, reach, x, y, z) => {
    const light = new THREE.PointLight(color, intensity, reach, 1.6);
    light.position.set(x, y, z);
    scene.add(light);
  };
  // Portées courtes : ces lampes n'éclairent pas la rue à travers les murs.
  for (const side of [-1, 1]) lamp(0xfff1dc, 4.5, SHOP.depth, SHOP.x + side * 1.7, 2, SHOP.front - SHOP.depth / 2);
  lamp(0xf2f6ff, 2.2, 2.6, VAN.x + 0.6, 2.0, VAN.z - 0.35);
}

/** Dalles entre le trottoir et la vitrine, dans la continuité du trottoir. */
function createForecourt(material) {
  const depth = STREET_LAYOUT.sidewalk + SHOP.front;
  const geometry = new THREE.PlaneGeometry(SHOP.width + 0.2, -depth).rotateX(-Math.PI / 2).translate(SHOP.x, 0.1, SHOP.front - depth / 2);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / PAVING, position.getZ(i) / PAVING);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** La base : le van garé devant le magasin d'équipement. Un lieu à part, avec sa propre scène. */
export class Base {
  /**
   * `city`, `skyline`, `materials` : la scène, la ville au loin et les matières du quartier, réutilisées ici.
   * `accept(contract)` : appelé quand le joueur choisit un contrat sur le tableau.
   */
  constructor({ camera, city, skyline, materials, anisotropy, progress, accept }) {
    this.camera = camera;
    this.panel = new Panel();
    this.scene = new THREE.Scene();
    addLight(this.scene, city);
    const horizon = new THREE.Mesh(skyline.geometry, skyline.material);
    horizon.renderOrder = skyline.renderOrder;
    this.scene.add(horizon);

    const street = createStreet(this.scene, BASE_STREET, anisotropy, materials.street);
    const houses = createHouses(this.scene, anisotropy, { houses: BASE_STREET.houses, materials: materials.houses });
    /** Le décor, pour la liste des lieux de main.js. */
    this.place = { scene: this.scene, start: START, colliders: [...street.colliders, ...houses.colliders, ...baseColliders()] };

    const own = createBaseMaterials(materials.houses);
    const products = new Products(own);
    const van = createVan(own);
    van.position.set(VAN.x, 0, VAN.z);
    this.gear = new VanGear(van, products, progress);
    this.door = new ContractDoor(van, () => createOffers(progress), accept);
    this.sections = new Sections(products, progress);
    this.scene.add(createShop(own), this.sections.group, van);
    this.scene.add(createForecourt(materials.street.paving));
    this.stations = [...this.door.stations, ...this.sections.stations];

    // Rien d'autre ne bouge ici : on ne recalcule pas les positions à chaque frame.
    this.scene.updateMatrixWorld(true);
    this.scene.traverse((object) => { object.matrixAutoUpdate = false; });
    this.refresh();
    progress.onChange(() => this.refresh());
  }

  /** Remet les panneaux, les rayons et le van à jour avec la progression. */
  refresh() {
    this.door.refresh();
    this.gear.refresh();
    this.sections.refresh();
  }

  reset() {
    this.panel.setVisible(true);
  }

  stop() {
    this.panel.show(null);
  }

  leave() {
    this.panel.setVisible(false);
  }

  update() {
    this.target = aimAt(this.camera, this.stations);
    this.panel.show(this.target?.describe() ?? null);
  }

  interact() {
    this.target?.act();
  }
}
