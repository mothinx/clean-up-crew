import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BIN_OFFSETS, HINGE, LITTER_MODELS, createContactShadowMaterial, createLid, createZone, createZoneHitbox } from './litterModels.js';
import { findTarget } from './litterRules.js';
import { ZONE_SIZE } from './wasteZones.js';

/** Contenance du sac sans upgrade. */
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

/** Nombre de détritus qu'un contrat peut poser. */
export const MAX_ITEMS = 40;

const UP = new THREE.Vector3(0, 1, 0);
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

/** Détritus à ramasser, sac du joueur et bacs où les jeter. */
export class Litter {
  #matrix = new THREE.Matrix4();
  #position = new THREE.Vector3();
  #scale = new THREE.Vector3();
  #direction = new THREE.Vector3();
  #getBagSize;
  #material;
  #zones = new Map(); // Bacs et couvercles de chaque scène déjà visitée.

  constructor(material, getBagSize = () => BAG_SIZE) {
    this.#getBagSize = getBagSize;
    this.bag = [];
    this.items = [];
    this.#material = material;
    this.#createMeshes(material);
  }

  /** Change de lieu : les détritus passent dans sa scène, avec ses obstacles et ses zones de déchets. */
  enter(world) {
    const { scene, colliders, groundHeight } = world;
    this.colliders = colliders;
    this.groundHeight = groundHeight;
    if (!this.#zones.has(scene)) this.#zones.set(scene, this.#addZones(world));
    Object.assign(this, this.#zones.get(scene));
    scene.add(this.mesh, this.shadows);
  }

  #addZones({ scene, meshes, colliders, groundHeight, wasteZones }) {
    const material = this.#material;
    const bins = [];
    const hitboxes = [];
    const geometries = wasteZones.map(({ x, z, angle }) => {
      const matrix = new THREE.Matrix4().makeRotationY(angle).setPosition(x, groundHeight(x, z), z);
      const point = (px, py, pz) => new THREE.Vector3(px, py, pz).applyMatrix4(matrix);
      for (const offset of BIN_OFFSETS) {
        bins.push({
          position: point(offset, 0.85, 1.2), // Devant le bac, hors de l'obstacle.
          radius: 0.65,
          mouth: point(offset, 1.05, 0.58),
          hinge: matrix.clone().multiply(new THREE.Matrix4().makeTranslation(offset, HINGE.y, HINGE.z)),
          lid: 0,
          open: 0,
        });
      }
      const box = new THREE.Box3().setFromPoints([point(-ZONE_SIZE.width / 2 + 0.05, 0, 0), point(ZONE_SIZE.width / 2 - 0.05, 0, 1.15)]);
      colliders.push({ minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z });
      hitboxes.push(createZoneHitbox().applyMatrix4(matrix));
      return createZone().applyMatrix4(matrix);
    });
    const zones = new THREE.Mesh(mergeGeometries(geometries), material);
    zones.castShadow = zones.receiveShadow = true;
    meshes.push(new THREE.Mesh(mergeGeometries(hitboxes), material)); // Le jet d'eau s'arrête dessus. Jamais affiché.
    const lids = new THREE.InstancedMesh(createLid(), material, bins.length);
    lids.castShadow = lids.receiveShadow = true;
    bins.forEach((bin, index) => lids.setMatrixAt(index, bin.hinge));
    scene.add(zones, lids);
    return { bins, lids };
  }

  #createMeshes(material) {
    const models = Object.fromEntries(Object.entries(LITTER_MODELS).map(([type, build]) => [type, build()]));
    const vertices = Object.values(models).reduce((sum, { attributes }) => sum + attributes.position.count, 0);
    this.mesh = new THREE.BatchedMesh(MAX_ITEMS, vertices, 0, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.sortObjects = false;
    this.shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), createContactShadowMaterial(), MAX_ITEMS);
    this.shadows.count = 0;
    this.shadows.frustumCulled = false; // Les ombres changent de place à chaque contrat.
    this.models = {};
    for (const [type, geometry] of Object.entries(models)) {
      geometry.computeBoundingBox();
      this.models[type] = { geometryId: this.mesh.addGeometry(geometry), size: geometry.boundingBox.getSize(new THREE.Vector3()) };
    }
  }

  /** Remplace tous les détritus. `definitions` : [type, x, z], voir src/contracts/. */
  load(definitions) {
    for (const { id } of this.items) this.mesh.deleteInstance(id);
    this.items = definitions.map((definition, index) => {
      const [type, x, z] = definition;
      const { geometryId, size } = this.models[type];
      const ground = new THREE.Vector3(x, this.groundHeight(x, z), z);
      const rotation = new THREE.Quaternion().setFromAxisAngle(UP, index * 2.4);
      return {
        definition,
        type,
        id: this.mesh.addInstance(geometryId),
        ground,
        rotation,
        position: ground.clone().setY(ground.y + size.y / 2),
        radius: Math.max(size.x, size.z) / 2 + 0.2,
        shadow: new THREE.Matrix4().compose(ground.clone().setY(ground.y + 0.006), rotation, new THREE.Vector3(size.x * 1.7, 1, size.z * 1.7)),
        state: 'ground', // ground, bag, thrown
        flight: null,
      };
    });
    this.shadows.count = this.items.length;
    this.mesh.boundingSphere = null; // Recalculée avec les nouvelles positions.
    this.reset();
  }

  get bagSize() { return this.#getBagSize(); }
  get total() { return this.items.length; }
  get left() { return this.items.filter(({ state }) => state !== 'thrown').length; }
  get onGround() { return this.items.filter(({ state }) => state === 'ground'); }

  /** Ce que la touche E ferait maintenant : { action: 'pick' | 'full' | 'throw' | 'empty', item ou bin }, ou null. */
  aim(camera) {
    camera.getWorldDirection(this.#direction);
    const target = findTarget(camera.position, this.#direction, [...this.onGround, ...this.bins], REACH, this.colliders);
    if (!target) return null;
    if (target.type) return { action: this.bag.length < this.bagSize ? 'pick' : 'full', item: target };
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
