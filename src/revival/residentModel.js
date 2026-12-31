import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Hauteur du modèle, en mètres, avant mise à l'échelle. */
export const MODEL_HEIGHT = 1.74;
/** Une couleur par partie, dans l'ordre des colonnes de l'image des couleurs. */
export const PARTS = ['skin', 'hair', 'top', 'trousers', 'shoes', 'eyes'];
const BODY = 0;
// Les membres sont numérotés pour le shader : jambe gauche, jambe droite, bras gauche, bras droit.
const LEGS = [1, 2];
const ARMS = [3, 4];

const lathe = (points, sides = 12) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides);
const ball = (radius, width = 14, height = 10) => new THREE.SphereGeometry(radius, width, height);

/** Un habitant de face vers +Z. Tous partagent ce modèle : seules la taille et les couleurs changent. */
export function createResidentGeometry() {
  const pieces = [];
  const add = (part, geometry, limb = BODY) => {
    const { count } = geometry.attributes.position;
    geometry.deleteAttribute('uv');
    const rig = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) rig.set([PARTS.indexOf(part), limb], i * 2);
    geometry.setAttribute('rig', new THREE.BufferAttribute(rig, 2));
    pieces.push(geometry);
  };

  add('trousers', lathe([[0, 0.8], [0.12, 0.82], [0.155, 0.9], [0.15, 1.0], [0, 1.01]]).scale(1, 1, 0.68));
  add('top', lathe([[0, 0.9], [0.178, 0.9], [0.168, 1.05], [0.185, 1.25], [0.19, 1.36], [0.15, 1.44], [0.065, 1.48], [0, 1.48]], 16).scale(1, 1, 0.7));
  add('skin', lathe([[0.055, 1.42], [0.05, 1.54]], 10));
  add('skin', ball(0.108).scale(0.9, 1.12, 1).translate(0, 1.615, 0.01));
  add('skin', ball(0.02, 8, 6).translate(0, 1.6, 0.12));
  add('hair', new THREE.SphereGeometry(0.118, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56).rotateX(-0.5).scale(0.95, 1.1, 1.04).translate(0, 1.632, -0.004));
  add('eyes', new THREE.TorusGeometry(0.032, 0.0045, 5, 10, 2).rotateZ(-Math.PI / 2 - 1).rotateX(0.25).translate(0, 1.592, 0.108));
  for (const side of [-1, 1]) {
    add('eyes', ball(0.012, 8, 6).translate(side * 0.036, 1.625, 0.106));
    add('skin', ball(0.022, 8, 6).scale(0.5, 1.2, 1).translate(side * 0.098, 1.61, 0));
  }

  // Coupes rapprochées au genou et au coude : le membre s'y plie.
  LEGS.forEach((limb, index) => {
    const x = index ? -0.085 : 0.085;
    add('trousers', lathe([[0.058, 0.09], [0.06, 0.3], [0.066, 0.42], [0.07, 0.48], [0.074, 0.54], [0.088, 0.75], [0.085, 0.9], [0, 0.93]], 10).translate(x, 0, 0), limb);
    add('shoes', ball(1, 10, 8).scale(0.052, 0.05, 0.125).translate(x, 0.05, 0.045), limb);
  });
  ARMS.forEach((limb, index) => {
    const x = index ? -0.208 : 0.208;
    add('top', lathe([[0, 1.1], [0.05, 1.1], [0.046, 1.15], [0.052, 1.3], [0.056, 1.38], [0.04, 1.43], [0, 1.44]], 10).translate(x, 0, 0), limb);
    add('skin', lathe([[0, 0.86], [0.028, 0.87], [0.033, 1.0], [0.038, 1.08], [0.038, 1.12]], 8).translate(x, 0, 0), limb);
    add('skin', ball(0.042, 8, 8).scale(0.7, 1.25, 1).translate(x, 0.83, 0.005), limb);
  });
  return mergeGeometries(pieces);
}

// `gait` : pas (radians), ampleur de la marche, salut, balancement de la main.
const POSE = /* glsl */`
attribute vec2 rig;
attribute vec4 gait;
uniform sampler2D residentColors;
varying vec3 vResident;
vec3 pivotX(vec3 p, float angle, float y) {
  float c = cos(angle), s = sin(angle);
  p.y -= y;
  return vec3(p.x, p.y * c - p.z * s + y, p.y * s + p.z * c);
}
vec3 pivotZ(vec3 p, float angle, vec2 at) {
  float c = cos(angle), s = sin(angle);
  p.xy -= at;
  return vec3(p.x * c - p.y * s + at.x, p.x * s + p.y * c + at.y, p.z);
}
/* origin = 1 pour un point, 0 pour une direction (normale). */
vec3 pose(vec3 p, float origin) {
  float limb = floor(rig.y + 0.5);
  if (limb < 0.5) return p;
  bool leg = limb < 2.5;
  bool right = mod(limb, 2.0) < 0.5;
  float phase = gait.x + (right ? PI : 0.0);
  if (leg) {
    float knee = 0.9 * gait.y * max(0.0, -cos(phase)) * (1.0 - smoothstep(0.42, 0.54, position.y));
    p = pivotX(p, knee, 0.48 * origin);
    return pivotX(p, 0.48 * gait.y * sin(phase), 0.9 * origin);
  }
  float raised = right ? gait.z : 0.0;
  float elbow = -(0.12 + 0.3 * gait.y) * (1.0 - smoothstep(1.06, 1.16, position.y));
  p = pivotX(p, elbow, 1.1 * origin);
  p = pivotX(p, -0.45 * gait.y * sin(phase) * (1.0 - raised), 1.39 * origin);
  return pivotZ(p, (right ? -1.0 : 1.0) * 0.07 - raised * (2.45 + gait.w), vec2(right ? -0.2 : 0.2, 1.39) * origin);
}`;

/** `colors` : image d'une ligne par habitant et d'une colonne par partie de `PARTS`. */
export function createResidentMaterial(colors) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.residentColors = { value: colors };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${POSE}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = pose(objectNormal, 0.0);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed = pose(transformed, 1.0);
        transformed.y += 0.025 * gait.y * abs(cos(gait.x)) - 0.02 * gait.y;
        vResident = texelFetch(residentColors, ivec2(int(rig.x + 0.5), gl_InstanceID), 0).rgb;`);
    shader.fragmentShader = `varying vec3 vResident;\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vResident;');
  };
  return material;
}
