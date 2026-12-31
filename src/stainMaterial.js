import * as THREE from 'three';

function createDataTexture(data, size, mipmaps) {
  const texture = new THREE.DataTexture(data, size, size);
  texture.flipY = true;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  texture.generateMipmaps = mipmaps;
  texture.anisotropy = mipmaps ? 4 : 1;
  texture.needsUpdate = true;
  return texture;
}

// `dirt` : part de saleté restante à cet endroit, de 1 (intacte) à 0 (propre).
// Les parties fines partent avant les épaisses, au lieu d'un fondu uniforme.
const MAP = /* glsl */`
#include <map_fragment>
vec4 stainDetail = texture2D( normalMap, vNormalMapUv );
vec4 stainMask = texture2D( cleanMask, vMapUv );
float dirt = clamp( stainMask.a / max( stainMask.r, 1.0 / 255.0 ), 0.0, 1.0 );
float breakAt = 0.45 * ( 1.0 - stainDetail.b );
diffuseColor.a *= smoothstep( breakAt, breakAt + 0.4, dirt );
float soaked = wetness * ( 1.0 - smoothstep( 0.6, 1.0, dirt ) );
diffuseColor.rgb *= 1.0 - 0.4 * soaked;
// Croûte des taches tenaces : brune et sombre, surtout là où la saleté est épaisse.
float caked = crust * ( 0.45 + 0.55 * stainDetail.b );
diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.2, 0.15, 0.11 ), caked );
`;

const ROUGHNESS = /* glsl */`
float roughnessFactor = mix( stainDetail.a, 0.2, max( soaked, 0.8 * caked ) );
`;

const NORMAL = /* glsl */`
vec2 stainSlope = ( stainDetail.xy * 2.0 - 1.0 ) * dirt;
normal = normalize( tbn * vec3( stainSlope, sqrt( max( 0.0, 1.0 - dot( stainSlope, stainSlope ) ) ) ) );
`;

function addCleaning(shader) {
  Object.assign(shader.uniforms, this.userData.uniforms);
  shader.fragmentShader = `uniform sampler2D cleanMask;\nuniform float wetness;\nuniform float crust;\n${shader.fragmentShader}`
    .replace('#include <map_fragment>', MAP)
    .replace('#include <roughnessmap_fragment>', ROUGHNESS)
    .replace('#include <normal_fragment_maps>', NORMAL);
}

/**
 * Matériau d'une tache dessinée par `paintStain`. `maskTexture` est à renvoyer à la carte
 * graphique après chaque coup d'outil. `wet` : la saleté fonce et brille pendant le nettoyage.
 * `level` : tache tenace, d'autant plus sombre et luisante.
 */
export function createStainMaterial({ size, color, detail, mask }, maskSize, { wet, level }) {
  const map = createDataTexture(color, size, true);
  map.colorSpace = THREE.SRGBColorSpace;
  const maskTexture = createDataTexture(mask, maskSize, false);
  const material = new THREE.MeshStandardMaterial({
    map,
    normalMap: createDataTexture(detail, size, true),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  material.userData.uniforms = { cleanMask: { value: maskTexture }, wetness: { value: wet ? 1 : 0 }, crust: { value: Math.min(1, level * 0.5) } };
  material.onBeforeCompile = addCleaning;
  return { material, maskTexture };
}
