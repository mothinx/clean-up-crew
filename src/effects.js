import * as THREE from 'three';
import { createRandom } from './random.js';

const COUNT = 320;
const DROP = 0;
const PUFF = 1;

// Sortes de particules, au choix de chaque outil (`particles`). `size` et `grow` en mètres, `drag` : freinage par l'air.
const KINDS = {
  spray: { sprite: DROP, size: 0.011, grow: 0, alpha: 0.75, life: 0.6, gravity: 9, drag: 0.6, away: 1.1, scatter: 2.3, spread: 0.06, color: 0xdcebf2 },
  mist: { sprite: PUFF, size: 0.14, grow: 0.75, alpha: 0.2, life: 0.8, gravity: -0.1, drag: 2.5, away: 1.0, scatter: 0.8, spread: 0.08, color: 0xe6eff4 },
  dust: { sprite: PUFF, size: 0.16, grow: 0.5, alpha: 0.6, life: 1.1, gravity: -0.12, drag: 2.2, away: 0.35, scatter: 0.6, spread: 0.24, color: 0xa8926f },
  grit: { sprite: DROP, size: 0.009, grow: 0, alpha: 0.9, life: 0.6, gravity: 7, drag: 1, away: 0.8, scatter: 0.9, spread: 0.24, color: 0x6b5638 },
  drops: { sprite: DROP, size: 0.009, grow: 0, alpha: 0.7, life: 0.45, gravity: 8, drag: 0.8, away: 0.7, scatter: 0.9, spread: 0.24, color: 0xc4d6de },
};
for (const kind of Object.values(KINDS)) kind.color = new THREE.Color(kind.color);

const random = createRandom(5);

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  return new THREE.CanvasTexture(canvas);
}

// Volute irrégulière, faite de petits nuages superposés.
const puffTexture = () => canvasTexture(128, 128, (ctx) => {
  for (let i = 0; i < 60; i++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * 34;
    const x = 64 + Math.cos(angle) * distance;
    const y = 64 + Math.sin(angle) * distance;
    const radius = 10 + random() * 18;
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, radius);
    cloud.addColorStop(0, 'rgba(255,255,255,.16)');
    cloud.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cloud;
    ctx.fillRect(0, 0, 128, 128);
  }
});

// Filets d'eau dans la longueur, fondus sur les bords. L'image boucle en hauteur.
const jetTexture = () => {
  const texture = canvasTexture(64, 256, (ctx) => {
    const halo = ctx.createLinearGradient(0, 0, 64, 0);
    halo.addColorStop(0, 'rgba(255,255,255,0)');
    halo.addColorStop(0.5, 'rgba(255,255,255,.42)');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 170; i++) {
      const offset = (random() + random() + random()) / 1.5 - 1;
      const y = random() * 256;
      const length = 20 + random() * 80;
      ctx.fillStyle = `rgba(255,255,255,${(0.12 + random() * 0.4) * (1 - Math.abs(offset))})`;
      for (const loop of [0, -256]) ctx.fillRect(32 + offset * 28, y + loop, 0.6 + random() * 1.4, length);
    }
  });
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
};

const createParticleMaterial = () => new THREE.ShaderMaterial({
  uniforms: { puff: { value: puffTexture() }, viewHeight: { value: 1 } },
  transparent: true,
  depthWrite: false,
  vertexShader: `
    attribute vec3 velocity;
    attribute vec4 tint;
    attribute vec3 shape; // taille, rotation, image
    uniform float viewHeight;
    varying vec4 vTint;
    varying vec3 vShape; // axe du trait, finesse (0 : volute)
    void main() {
      vec4 view = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * view;
      float pixels = viewHeight * 0.5 * projectionMatrix[1][1] / max(0.05, -view.z);
      float size = max(1.5, shape.x * pixels);
      vTint = tint;
      vShape = vec3(cos(shape.y), sin(shape.y), 0.0);
      if (shape.z < 0.5) {
        // Une goutte rapide laisse une traînée, comme sur une photo.
        // Bornée à l'écran : contre un mur, une goutte ne doit pas devenir une tache blanche.
        size = min(size, viewHeight * 0.008);
        vec2 trail = (viewMatrix * vec4(velocity, 0.0)).xy * 0.022 * pixels;
        float len = length(trail);
        trail *= min(1.0, viewHeight * 0.05 / max(len, 0.001));
        len = length(trail);
        vShape = vec3(len > 0.01 ? trail / len : vec2(1.0, 0.0), size / (size + len));
        vTint.a *= 0.35 + 0.65 * vShape.z;
        size += len;
      }
      gl_PointSize = size;
    }`,
  fragmentShader: `
    uniform sampler2D puff;
    varying vec4 vTint;
    varying vec3 vShape;
    void main() {
      vec2 p = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y) - 0.5;
      p = vec2(dot(p, vShape.xy), dot(p, vec2(-vShape.y, vShape.x)));
      float alpha;
      if (vShape.z > 0.0) alpha = 1.0 - smoothstep(0.3, 0.5, length(vec2(p.x, p.y / vShape.z)));
      else alpha = texture2D(puff, p + 0.5).a;
      gl_FragColor = vec4(vTint.rgb, vTint.a * alpha);
      if (gl_FragColor.a < 0.004) discard;
      #include <colorspace_fragment>
    }`,
});

// Ruban de la buse (z = 0) à l'impact (z = 1), qui s'élargit et devient plus transparent.
function jetGeometry() {
  const geometry = new THREE.PlaneGeometry(1, 1, 1, 16);
  const { position, uv } = geometry.attributes;
  const colors = new Float32Array(position.count * 4).fill(1);
  for (let i = 0; i < position.count; i++) {
    const along = uv.getY(i);
    position.setXYZ(i, position.getX(i) * (0.06 + along * 0.94), 0, along);
    colors[i * 4 + 3] = 1 - along * 0.55;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  return geometry;
}

/** Jet d'eau, éclaboussures et poussière : une seule réserve de particules réutilisées. */
export class Effects {
  #next = 0;
  #alive = false;
  #pending = new Map(Object.values(KINDS).map((kind) => [kind, 0]));
  #target = new THREE.Vector3();
  #x = new THREE.Vector3();
  #y = new THREE.Vector3();
  #z = new THREE.Vector3();
  #basis = new THREE.Matrix4();

  constructor() {
    this.particles = Array.from({ length: COUNT }, () => ({ kind: null, age: 0, life: 0, scale: 1, position: new THREE.Vector3(), velocity: new THREE.Vector3() }));
    const geometry = new THREE.BufferGeometry();
    const attribute = (name, size) => {
      const buffer = new THREE.BufferAttribute(new Float32Array(COUNT * size), size).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, buffer);
      return buffer;
    };
    this.buffers = { position: attribute('position', 3), velocity: attribute('velocity', 3), tint: attribute('tint', 4), shape: attribute('shape', 3) };
    this.points = new THREE.Points(geometry, createParticleMaterial());
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
    this.points.visible = false;
    const size = new THREE.Vector2();
    this.points.onBeforeRender = (renderer) => {
      this.points.material.uniforms.viewHeight.value = renderer.getDrawingBufferSize(size).y;
    };

    this.jet = new THREE.Mesh(jetGeometry(), new THREE.MeshBasicMaterial({
      map: jetTexture(), color: 0xe8f2f7, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }));
    this.jet.matrixAutoUpdate = false;
    this.jet.frustumCulled = false;
    this.jet.renderOrder = 1;
    this.jet.visible = false;
  }

  /** Change de lieu : les effets passent dans sa scène et retombent sur son sol. */
  enter({ scene, groundHeight }) {
    scene.add(this.points, this.jet);
    this.groundHeight = groundHeight;
  }

  #emit(kind, origin, normal) {
    const i = this.#next;
    this.#next = (i + 1) % COUNT;
    const particle = this.particles[i];
    const { position, velocity } = particle;
    const jitter = () => (Math.random() - 0.5) * 2;
    // Tout part du côté visible de la surface, jamais à travers.
    const outward = (vector) => vector.addScaledVector(normal, Math.max(0, -2 * vector.dot(normal)));
    outward(position.set(jitter(), jitter(), jitter()).multiplyScalar(kind.spread)).add(origin).addScaledVector(normal, 0.02);
    outward(velocity.set(jitter(), jitter(), jitter()).multiplyScalar(kind.scatter)).addScaledVector(normal, kind.away * Math.random());
    particle.kind = kind;
    particle.age = 0;
    particle.life = kind.life * (0.6 + Math.random() * 0.4);
    particle.scale = 0.6 + Math.random() * 0.9;
    const shade = 0.85 + Math.random() * 0.2;
    this.buffers.tint.setXYZW(i, kind.color.r * shade, kind.color.g * shade, kind.color.b * shade, 0);
    this.buffers.shape.setXYZ(i, 0, Math.random() * Math.PI * 2, kind.sprite);
    this.#alive = true;
  }

  /** `hit` : point touché, ou null si l'outil est utilisé dans le vide. `nozzle` : départ du jet, ou null. */
  use(dt, tool, camera, hit, nozzle) {
    if (nozzle) this.#updateJet(dt, camera, hit, tool, nozzle);
    if (!hit) return;
    for (const name in tool.particles) {
      const kind = KINDS[name];
      const pending = this.#pending.get(kind) + dt * tool.particles[name];
      const count = Math.floor(pending);
      this.#pending.set(kind, pending - count);
      for (let i = 0; i < count; i++) this.#emit(kind, hit.point, hit.normal);
    }
  }

  #updateJet(dt, camera, hit, { reach, width: scale }, nozzle) {
    const target = hit ? this.#target.copy(hit.point) : camera.localToWorld(this.#target.set(0, 0, -reach));
    this.#z.subVectors(target, nozzle);
    const length = this.#z.length();
    // Mur collé au joueur : la buse est déjà derrière la surface, on n'affiche pas le jet.
    this.jet.visible = !hit || this.#x.subVectors(nozzle, target).dot(hit.normal) > 0.05;
    // Le ruban pivote autour de son axe pour toujours faire face au joueur.
    this.#z.normalize();
    this.#y.subVectors(camera.position, nozzle);
    this.#x.crossVectors(this.#y, this.#z).normalize();
    this.#y.crossVectors(this.#z, this.#x);
    const width = scale * Math.min(0.42, 0.1 + length * 0.05) * (0.94 + Math.random() * 0.12);
    this.#basis.makeBasis(this.#x.multiplyScalar(width), this.#y, this.#z.multiplyScalar(length)).setPosition(nozzle);
    this.jet.matrix.copy(this.#basis);
    this.jet.matrixWorldNeedsUpdate = true;
    const { map } = this.jet.material;
    map.repeat.y = length / 2.5;
    map.offset.y = (map.offset.y - dt * 7) % 1;
  }

  stop() {
    this.jet.visible = false;
  }

  update(dt) {
    if (!this.#alive) return;
    this.#alive = false;
    const { position: positions, velocity: velocities, tint, shape } = this.buffers;
    for (let i = 0; i < COUNT; i++) {
      const particle = this.particles[i];
      const { kind, position, velocity } = particle;
      if (!kind) continue;
      particle.age += dt;
      if (particle.age >= particle.life) {
        particle.kind = null;
        tint.setW(i, 0);
        shape.setX(i, 0);
        continue;
      }
      this.#alive = true;
      velocity.multiplyScalar(Math.exp(-kind.drag * dt));
      velocity.y -= kind.gravity * dt;
      position.addScaledVector(velocity, dt);
      const floor = this.groundHeight(position.x, position.z) + 0.01;
      if (position.y < floor) {
        // Petit rebond, puis la particule s'arrête au sol.
        position.y = floor;
        velocity.multiplyScalar(0.3);
        velocity.y = Math.abs(velocity.y);
      }
      const progress = particle.age / particle.life;
      const fade = kind.sprite === PUFF ? Math.min(1, progress * 8) * (1 - progress) : 1 - progress ** 3;
      positions.setXYZ(i, position.x, position.y, position.z);
      velocities.setXYZ(i, velocity.x, velocity.y, velocity.z);
      tint.setW(i, kind.alpha * fade);
      shape.setX(i, (kind.size + kind.grow * progress) * particle.scale);
    }
    this.points.visible = this.#alive;
    for (const buffer of Object.values(this.buffers)) buffer.needsUpdate = true;
  }
}
