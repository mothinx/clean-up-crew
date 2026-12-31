import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BIN_OFFSETS, HINGE, LITTER_MODELS, ZONE_SIZE, createContactShadowMaterial, createLid, createZone, createZoneHitbox } from './litterModels.js';
import { findTarget } from './litterRules.js';
import { HALF_LENGTH, groundHeight } from './world.js';

export const BAG_SIZE = 5;
const REACH = 3.2;
const FLIGHT_SECONDS = 0.35;
const LID_OPEN = -1.75;

export const LITTER_TYPES = {
  can: 'Canette',
  bottle: 'Bouteille en plastique',
  glass: 'Bouteille en verre',
  cup: 'Gobelet de café',
  pizza: 'Carton de pizza',
  paper: 'Journal froissé',
  chips: 'Paquet de chips',
  bag: 'Sac-poubelle',
};

// Pour ajouter un détritus : [type, x, z], hors des maisons et des obstacles.
export const LITTER = [
  ['can', -17.6, -1.2], ['chips', -12.2, 2.8], ['pizza', -11.6, -5.4],
  ['bag', -19.8, 9.6], ['paper', -5.8, 1.1], ['glass', -5.6, -8.6],
  ['bottle', -3.2, 3.2], ['cup', 2.6, -3.1], ['bag', -8.2, 16.9],
  ['chips', 3.4, 5.6], ['can', 7.6, -2.2], ['paper', 6.4, -9.2],
  ['bottle', 1.2, -17.4], ['cup', 13.2, 3.1], ['glass', 12.6, 17.6],
  ['pizza', 17.2, -5.6], ['bag', 20.6, 8.8], ['bottle', 20.4, -1.8],
];

// Dos de la zone contre un mur. `angle` : direction vers laquelle elle s'ouvre (0 = +Z).
export const ZONES = [
  { x: -HALF_LENGTH, z: -8, angle: Math.PI / 2 },
  { x: 9.5, z: 9.8, angle: -Math.PI / 2 },
  { x: HALF_LENGTH, z: -8.5, angle: -Math.PI / 2 },
];

const UP = new THREE.Vector3(0, 1, 0);
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

/** Détritus à ramasser, sac du joueur et bacs où les jeter. */
export class Litter {
  #matrix = new THREE.Matrix4();
  #position = new THREE.Vector3();
  #scale = new THREE.Vector3();
  #direction = new THREE.Vector3();

  constructor(scene, world, material) {
    this.bag = [];
    this.colliders = world.colliders;
    this.#addZones(scene, world, material);
    this.#addItems(scene, material);
  }

  #addZones(scene, world, material) {
    this.bins = [];
    const hitboxes = [];
    const geometries = ZONES.map(({ x, z, angle }) => {
      const matrix = new THREE.Matrix4().makeRotationY(angle).setPosition(x, groundHeight(z), z);
      const point = (px, py, pz) => new THREE.Vector3(px, py, pz).applyMatrix4(matrix);
      for (const offset of BIN_OFFSETS) {
        this.bins.push({
          position: point(offset, 0.85, 1.2), // Devant le bac, hors de l'obstacle.
          radius: 0.65,
          mouth: point(offset, 1.05, 0.58),
          hinge: matrix.clone().multiply(new THREE.Matrix4().makeTranslation(offset, HINGE.y, HINGE.z)),
          lid: 0,
          open: 0,
        });
      }
      const box = new THREE.Box3().setFromPoints([point(-ZONE_SIZE.width / 2 + 0.05, 0, 0), point(ZONE_SIZE.width / 2 - 0.05, 0, 1.15)]);
      world.colliders.push({ minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z });
      hitboxes.push(createZoneHitbox().applyMatrix4(matrix));
      return createZone().applyMatrix4(matrix);
    });
    const zones = new THREE.Mesh(mergeGeometries(geometries), material);
    zones.castShadow = zones.receiveShadow = true;
    world.meshes.push(new THREE.Mesh(mergeGeometries(hitboxes), material)); // Le jet d'eau s'arrête dessus. Jamais affiché.
    this.lids = new THREE.InstancedMesh(createLid(), material, this.bins.length);
    this.lids.castShadow = this.lids.receiveShadow = true;
    this.bins.forEach((bin, index) => this.lids.setMatrixAt(index, bin.hinge));
    scene.add(zones, this.lids);
  }

  #addItems(scene, material) {
    const models = Object.fromEntries(Object.entries(LITTER_MODELS).map(([type, build]) => [type, build()]));
    const vertices = Object.values(models).reduce((sum, { attributes }) => sum + attributes.position.count, 0);
    this.mesh = new THREE.BatchedMesh(LITTER.length, vertices, 0, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.sortObjects = false;
    this.shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), createContactShadowMaterial(), LITTER.length);
    const geometryIds = {};
    const sizes = {};
    for (const [type, geometry] of Object.entries(models)) {
      geometryIds[type] = this.mesh.addGeometry(geometry);
      geometry.computeBoundingBox();
      sizes[type] = geometry.boundingBox.getSize(new THREE.Vector3());
    }
    this.items = LITTER.map(([type, x, z], index) => {
      const size = sizes[type];
      const ground = new THREE.Vector3(x, groundHeight(z), z);
      const rotation = new THREE.Quaternion().setFromAxisAngle(UP, index * 2.4);
      return {
        type,
        id: this.mesh.addInstance(geometryIds[type]),
        ground,
        rotation,
        position: ground.clone().setY(ground.y + size.y / 2),
        radius: Math.max(size.x, size.z) / 2 + 0.2,
        shadow: new THREE.Matrix4().compose(ground.clone().setY(ground.y + 0.006), rotation, new THREE.Vector3(size.x * 1.7, 1, size.z * 1.7)),
        state: 'ground', // ground, bag, thrown
        flight: null,
      };
    });
    scene.add(this.mesh, this.shadows);
    this.reset();
  }

  get total() { return this.items.length; }
  get left() { return this.items.filter(({ state }) => state !== 'thrown').length; }
  get onGround() { return this.items.filter(({ state }) => state === 'ground'); }

  /** Ce que la touche E ferait maintenant : { action: 'pick' | 'full' | 'throw' | 'empty', item ou bin }, ou null. */
  aim(camera) {
    camera.getWorldDirection(this.#direction);
    const target = findTarget(camera.position, this.#direction, [...this.onGround, ...this.bins], REACH, this.colliders);
    if (!target) return null;
    if (target.type) return { action: this.bag.length < BAG_SIZE ? 'pick' : 'full', item: target };
    return { action: this.bag.length ? 'throw' : 'empty', bin: target };
  }

  /** Touche E. Renvoie l'action faite, ou null. */
  interact(camera) {
    const target = this.aim(camera);
    const hand = camera.position.clone().addScaledVector(this.#direction, 0.3);
    hand.y -= 0.5;
    if (target?.action === 'pick') {
      const { item } = target;
      item.state = 'bag';
      item.flight = { from: item.ground, to: hand, time: 0, arc: 0.1 };
      this.bag.push(item);
      this.shadows.setMatrixAt(item.id, HIDDEN);
      this.shadows.instanceMatrix.needsUpdate = true;
      return 'pick';
    }
    if (target?.action === 'throw') {
      this.bag.forEach((item, index) => {
        item.state = 'thrown';
        item.flight = { from: hand, to: target.bin.mouth, time: -0.12 - index * 0.1, arc: 0.45 };
      });
      target.bin.open = 0.12 + this.bag.length * 0.1 + FLIGHT_SECONDS;
      this.bag = [];
      return 'throw';
    }
    return null;
  }

  /** Anime les objets. Renvoie vrai quand les ombres de la ville sont à recalculer. */
  update(dt) {
    let settled = false;
    for (const item of this.items) {
      if (!item.flight) continue;
      this.#fly(item, dt);
      settled ||= !item.flight && item.state === 'bag';
    }
    this.bins.forEach((bin, index) => {
      bin.open = Math.max(0, bin.open - dt);
      const goal = bin.open > 0 ? 1 : 0;
      if (bin.lid === goal) return;
      bin.lid = goal ? Math.min(1, bin.lid + dt * 7) : Math.max(0, bin.lid - dt * 4);
      settled ||= bin.lid === 0;
      this.lids.setMatrixAt(index, this.#matrix.makeRotationX(bin.lid * LID_OPEN).premultiply(bin.hinge));
      this.lids.instanceMatrix.needsUpdate = true;
    });
    return settled;
  }

  #fly(item, dt) {
    const { flight } = item;
    flight.time += dt;
    const t = flight.time / FLIGHT_SECONDS;
    this.mesh.setVisibleAt(item.id, t >= 0 && t < 1);
    if (t >= 1) item.flight = null;
    if (t < 0 || t >= 1) return;
    this.#position.lerpVectors(flight.from, flight.to, t);
    this.#position.y += flight.arc * 4 * t * (1 - t);
    // Rétrécit près du joueur, pour ne pas passer en gros plan devant la caméra.
    this.#scale.setScalar(item.state === 'bag' ? 1 - 0.7 * t : 0.5 + 0.5 * Math.sin(t * Math.PI));
    this.mesh.setMatrixAt(item.id, this.#matrix.compose(this.#position, item.rotation, this.#scale));
  }

  reset() {
    this.bag = [];
    for (const item of this.items) {
      item.state = 'ground';
      item.flight = null;
      this.mesh.setMatrixAt(item.id, this.#matrix.compose(item.ground, item.rotation, this.#scale.setScalar(1)));
      this.mesh.setVisibleAt(item.id, true);
      this.shadows.setMatrixAt(item.id, item.shadow);
    }
    this.shadows.instanceMatrix.needsUpdate = true;
  }
}
