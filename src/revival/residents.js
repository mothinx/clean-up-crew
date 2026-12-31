import * as THREE from 'three';
import { createContactShadowMaterial } from '../litterModels.js';
import { LOOKS } from './looks.js';
import { MODEL_HEIGHT, PARTS, createResidentGeometry, createResidentMaterial } from './residentModel.js';
import { Walker } from './walker.js';

const EYES = 0x1d1712;

function createColors(looks) {
  const color = new THREE.Color();
  const data = new Uint8Array(looks.flatMap((look) => PARTS.flatMap((part) => {
    const value = color.setHex(look[part] ?? EYES).getHex();
    return [value >> 16, (value >> 8) & 255, value & 255, 255];
  })));
  const texture = new THREE.DataTexture(data, PARTS.length, looks.length);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Nombre d'habitants dehors : le premier sort tôt, le dernier quand tout est propre. */
export const outside = (overall, total) => Math.floor(overall * total + 0.001);

/**
 * Les habitants ressortent un par un. `walks` : une promenade par habitant, voir places/index.js.
 * Deux draw calls pour tous. Ils n'ont qu'une ombre de contact : les ombres de la ville ne sont pas recalculées pour eux.
 */
export function residents({ scene, life, place: { walks = [] }, groundHeight }) {
  if (walks.length === 0) return { update() {} };
  const looks = walks.map((_, index) => LOOKS[index % LOOKS.length]);
  const walkers = walks.map((path, index) => new Walker(path, looks[index].speed));
  const geometry = createResidentGeometry();
  const gait = new THREE.InstancedBufferAttribute(new Float32Array(walks.length * 4), 4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('gait', gait);
  const people = new THREE.InstancedMesh(geometry, createResidentMaterial(createColors(looks)), walks.length);
  people.receiveShadow = true;
  const shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), createContactShadowMaterial(), walks.length);
  for (const mesh of [people, shadows]) {
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false; // Ils se déplacent : leur volume englobant changerait à chaque frame.
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
  }
  const transform = new THREE.Object3D();
  const place = (mesh, index) => {
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
  };

  let time = 0;
  return {
    reset() {
      for (const walker of walkers) walker.reset();
    },
    update({ dt, player }) {
      const count = outside(life.overall, walkers.length);
      people.count = shadows.count = count;
      people.visible = shadows.visible = count > 0;
      if (count === 0) return;
      time += dt;
      for (let index = 0; index < count; index++) {
        const walker = walkers[index];
        walker.update(dt, player);
        const ground = groundHeight(walker.x, walker.z);
        transform.position.set(walker.x, ground, walker.z);
        transform.rotation.y = walker.heading;
        transform.scale.setScalar(looks[index].height / MODEL_HEIGHT);
        place(people, index);
        transform.position.y = ground + 0.008;
        transform.scale.setScalar(0.85);
        place(shadows, index);
        gait.setXYZW(index, walker.phase, walker.swing, walker.wave, Math.sin(time * 9) * 0.22);
      }
      people.instanceMatrix.needsUpdate = shadows.instanceMatrix.needsUpdate = gait.needsUpdate = true;
    },
  };
}
