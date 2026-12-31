import * as THREE from 'three';

/** rate : alpha effacé par seconde sur une tache adaptée. slowRate : sur les autres. */
export const TOOLS = [
  { id: 'washer', name: 'Nettoyeur haute pression', short: 'Haute pression', reach: 9, radius: 0.34, rate: 1500, slowRate: 230 },
  { id: 'broom', name: 'Balai', short: 'Balai', reach: 3.4, radius: 0.5, rate: 1100, slowRate: 170 },
  { id: 'mop', name: 'Serpillière', short: 'Serpillière', reach: 3.4, radius: 0.45, rate: 1100, slowRate: 170 },
];

const material = (color, options) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...options });

function part(group, geometry, mat, x, y, z, rx = 0) {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.x = rx;
  group.add(mesh);
  return mesh;
}

// Chaque outil est construit le long de -Z : la tête est devant, la main derrière.
const BUILDERS = {
  washer(group) {
    const yellow = material(0xf2b81f);
    const dark = material(0x25282c);
    part(group, new THREE.CapsuleGeometry(0.042, 0.16, 4, 12), yellow, 0, 0, -0.02, Math.PI / 2);
    part(group, new THREE.BoxGeometry(0.045, 0.2, 0.06), dark, 0, -0.13, 0.08, 0.25);
    part(group, new THREE.CylinderGeometry(0.017, 0.017, 0.65, 10), material(0x9aa2a8, { metalness: 0.7, roughness: 0.3 }), 0, 0.01, -0.45, Math.PI / 2);
    part(group, new THREE.CylinderGeometry(0.034, 0.024, 0.1, 10), dark, 0, 0.01, -0.8, Math.PI / 2);
    group.position.set(0.3, -0.27, -0.5);
    group.rotation.set(0.12, 0.14, 0);
  },
  broom(group) {
    part(group, new THREE.CylinderGeometry(0.018, 0.018, 1.5, 10), material(0xb98a55), 0, 0, -0.55, Math.PI / 2);
    part(group, new THREE.BoxGeometry(0.46, 0.07, 0.07), material(0xb23a2e), 0, 0, -1.32);
    const bristles = material(0xd9b56a, { roughness: 1 });
    for (let i = 0; i < 12; i++) part(group, new THREE.BoxGeometry(0.026, 0.055, 0.17), bristles, -0.2 + i * 0.0365, 0, -1.43);
    group.position.set(0.36, -0.42, -0.35);
    group.rotation.set(0.06, 0.2, 0);
  },
  mop(group) {
    part(group, new THREE.CylinderGeometry(0.018, 0.018, 1.5, 10), material(0x3f7fb5), 0, 0, -0.55, Math.PI / 2);
    part(group, new THREE.BoxGeometry(0.26, 0.05, 0.06), material(0x2c5a82), 0, 0, -1.31);
    const strands = material(0xe6e2d6, { roughness: 1 });
    for (let i = 0; i < 11; i++) {
      const strand = part(group, new THREE.CapsuleGeometry(0.024, 0.24, 3, 6), strands, -0.17 + i * 0.034, 0, -1.45, Math.PI / 2);
      strand.rotation.z = (i - 5) * 0.07;
    }
    group.position.set(0.36, -0.42, -0.35);
    group.rotation.set(0.06, 0.2, 0);
  },
};

/** Outil tenu en main, rendu dans sa propre scène pour ne jamais traverser les murs. */
export class ToolView {
  constructor(aspect) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.01, 10);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2.4));
    const light = new THREE.DirectionalLight(0xffffff, 1.8);
    light.position.set(-1, 2, 1);
    this.scene.add(light);
    this.groups = TOOLS.map(({ id }) => {
      const pivot = new THREE.Group();
      const group = new THREE.Group();
      BUILDERS[id](group);
      pivot.add(group);
      this.scene.add(pivot);
      return pivot;
    });
    this.time = 0;
    this.select(0);
  }

  select(index) {
    this.index = index;
    this.raise = 0;
    this.groups.forEach((group, i) => { group.visible = i === index; });
  }

  update(dt, using, moving) {
    this.time += dt;
    this.raise = Math.min(1, this.raise + dt * 6);
    const pivot = this.groups[this.index];
    const bob = moving ? Math.sin(this.time * 9) * 0.008 : 0;
    pivot.position.set(0, bob - (1 - this.raise) * 0.4, 0);
    pivot.rotation.set(0, 0, 0);
    if (!using) return;
    if (TOOLS[this.index].id === 'washer') {
      pivot.position.x += (Math.random() - 0.5) * 0.006;
      pivot.position.y += (Math.random() - 0.5) * 0.006;
    } else {
      pivot.rotation.y = Math.sin(this.time * 11) * 0.13;
      pivot.position.z = Math.cos(this.time * 11) * 0.05 - 0.05;
    }
  }
}
