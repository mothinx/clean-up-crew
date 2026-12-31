import * as THREE from 'three';

const COUNT = 260;
const HIDDEN_Y = -50;
const COLORS = {
  washer: new THREE.Color(0xe4f3fb),
  broom: new THREE.Color(0xb79a6c),
  mop: new THREE.Color(0xb8d4e2),
};

function dotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.arc(16, 16, 14, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
}

/** Jet d'eau, éclaboussures et poussière : une seule réserve de particules réutilisées. */
export class Effects {
  #next = 0;
  #pending = 0;
  #nozzle = new THREE.Vector3();
  #direction = new THREE.Vector3();

  constructor(scene) {
    this.particles = Array.from({ length: COUNT }, () => ({ velocity: new THREE.Vector3(), life: 0, gravity: 0 }));
    const geometry = new THREE.BufferGeometry();
    this.positions = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
    this.colors = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
    for (let i = 0; i < COUNT; i++) this.positions.setY(i, HIDDEN_Y);
    geometry.setAttribute('position', this.positions);
    geometry.setAttribute('color', this.colors);
    this.points = new THREE.Points(geometry, new THREE.PointsMaterial({
      size: 0.05, map: dotTexture(), vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false,
    }));
    this.points.frustumCulled = false;
    scene.add(this.points);

    // Cône allongé, de la buse (origine) vers +Z.
    const cone = new THREE.CylinderGeometry(0.1, 0.012, 1, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    this.jet = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({
      color: 0xe4f3fb, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide,
    }));
    this.jet.visible = false;
    scene.add(this.jet);
  }

  #emit(origin, spread, velocity, scatter, life, gravity, color) {
    const i = this.#next;
    this.#next = (i + 1) % COUNT;
    const jitter = (amount) => (Math.random() - 0.5) * 2 * amount;
    this.positions.setXYZ(i, origin.x + jitter(spread), origin.y + jitter(spread), origin.z + jitter(spread));
    this.colors.setXYZ(i, color.r, color.g, color.b);
    const particle = this.particles[i];
    particle.velocity.set(velocity.x + jitter(scatter), velocity.y + jitter(scatter), velocity.z + jitter(scatter));
    particle.life = life * (0.6 + Math.random() * 0.4);
    particle.gravity = gravity;
  }

  /** `hit` : point touché, ou null si l'outil est utilisé dans le vide. */
  use(dt, toolId, camera, hit, reach) {
    const color = COLORS[toolId];
    this.#pending = Math.min(this.#pending + dt * 90, 12);
    const count = Math.floor(this.#pending);
    this.#pending -= count;

    if (toolId === 'washer') {
      camera.localToWorld(this.#nozzle.set(0.2, -0.17, -1.25));
      const target = hit?.point ?? camera.localToWorld(new THREE.Vector3(0, 0, -reach));
      this.#direction.subVectors(target, this.#nozzle);
      const length = this.#direction.length();
      // Mur collé au joueur : la buse est déjà derrière la surface, on n'affiche pas le jet.
      this.jet.visible = !hit || hit.distance > 1.4;
      this.jet.position.copy(this.#nozzle);
      this.jet.lookAt(target);
      this.jet.scale.set(1, 1, length);
    }
    if (!hit) return;
    const bounce = this.#direction.copy(hit.normal).multiplyScalar(toolId === 'washer' ? 2 : 0.6);
    const [spread, scatter, gravity] = toolId === 'washer' ? [0.1, 1.5, 7] : toolId === 'mop' ? [0.3, 0.7, 5] : [0.35, 0.8, 0.8];
    for (let i = 0; i < count; i++) this.#emit(hit.point, spread, bounce, scatter, 0.55, gravity, color);
  }

  stop() {
    this.jet.visible = false;
  }

  update(dt) {
    let changed = false;
    this.particles.forEach((particle, i) => {
      if (particle.life <= 0) return;
      changed = true;
      particle.life -= dt;
      particle.velocity.y -= particle.gravity * dt;
      const { x, y, z } = particle.velocity;
      const nextY = particle.life > 0 ? Math.max(0.03, this.positions.getY(i) + y * dt) : HIDDEN_Y;
      this.positions.setXYZ(i, this.positions.getX(i) + x * dt, nextY, this.positions.getZ(i) + z * dt);
    });
    if (changed) this.positions.needsUpdate = this.colors.needsUpdate = true;
  }
}
