import * as THREE from 'three';
import { MAP_SIZE } from './life.js';

// Aspect d'un endroit mort, puis vivant. 1 = les couleurs d'origine des textures.
const SATURATION = [0.25, 1.15];
const BRIGHTNESS = [0.8, 1];
// Un endroit s'allume (fenêtres, lampadaires) quand il est presque propre.
const LIGHTS_ON = [0.55, 0.9];

const range = ([from, to]) => `mix(${from.toFixed(2)}, ${to.toFixed(2)}, life)`;

const VERTEX = /* glsl */`
#include <project_vertex>
vec4 lifePosition = vec4(transformed, 1.0);
#ifdef USE_BATCHING
  lifePosition = batchingMatrix * lifePosition;
#endif
#ifdef USE_INSTANCING
  lifePosition = instanceMatrix * lifePosition;
#endif
vLifeUv = ((modelMatrix * lifePosition).xz - lifeArea.xy) / lifeArea.zw;`;

// Avant la conversion des couleurs et le brouillard, pour que le lointain garde sa teinte.
const FRAGMENT = (glow) => /* glsl */`
float life = texture2D(lifeMap, vLifeUv).r;
gl_FragColor.rgb = max(vec3(0.0), mix(vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), gl_FragColor.rgb, ${range(SATURATION)}));
gl_FragColor.rgb *= ${range(BRIGHTNESS)};
${glow ? `gl_FragColor.rgb += lifeGlow * (0.12 + 1.6 * diffuseColor.rgb) * smoothstep(${LIGHTS_ON.map((edge) => edge.toFixed(2)).join(', ')}, life);` : ''}
#include <tonemapping_fragment>`;

/** Copie d'une matière qui suit la vie du lieu. L'original peut servir dans d'autres lieux, il ne change pas. */
function revive(material, uniforms) {
  const { userData, onBeforeCompile } = material;
  const { glow } = userData;
  const copy = material.clone();
  copy.userData = userData; // clone() en ferait une copie JSON.
  const key = `${material.customProgramCacheKey()}|life${glow === undefined ? '' : '-glow'}`;
  copy.customProgramCacheKey = () => key;
  copy.onBeforeCompile = function (shader, renderer) {
    onBeforeCompile.call(this, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    if (glow !== undefined) shader.uniforms.lifeGlow = { value: new THREE.Color(glow) };
    shader.vertexShader = `uniform vec4 lifeArea;\nvarying vec2 vLifeUv;\n${shader.vertexShader}`
      .replace('#include <project_vertex>', VERTEX);
    shader.fragmentShader = `uniform sampler2D lifeMap;\nuniform vec3 lifeGlow;\nvarying vec2 vLifeUv;\n${shader.fragmentShader}`
      .replace('#include <tonemapping_fragment>', FRAGMENT(glow !== undefined));
  };
  return copy;
}

/**
 * Rend ses couleurs au décor, endroit par endroit. Agit sur tout ce qui est déjà dans la scène.
 * Une matière dont `userData.glow` est une couleur s'allume en plus quand son endroit revit.
 */
export function colours({ scene, life }) {
  const { halfLength, halfWidth } = life;
  const texture = new THREE.DataTexture(life.map, MAP_SIZE, MAP_SIZE, THREE.RedFormat);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  const uniforms = {
    lifeMap: { value: texture },
    lifeArea: { value: new THREE.Vector4(-halfLength, -halfWidth, halfLength * 2, halfWidth * 2) },
  };
  const copies = new Map();
  const follow = (material) => {
    if (material.isShaderMaterial || !material.colorWrite) return material;
    if (!copies.has(material)) copies.set(material, revive(material, uniforms));
    return copies.get(material);
  };
  scene.traverse((object) => {
    if (object.material) object.material = Array.isArray(object.material) ? object.material.map(follow) : follow(object.material);
  });
  return { update({ changed }) { if (changed) texture.needsUpdate = true; } };
}
