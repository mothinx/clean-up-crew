import * as THREE from 'three';

const DULL = 0.72; // Part de la lumière qui reste quand tout est sale.
const OVERCAST = new THREE.Color(0xdfe4ea); // Teinte du soleil derrière les nuages.

/** Le soleil perce peu à peu : la lumière du lieu remonte jusqu'à son réglage d'origine. */
export function daylight({ scene, life }) {
  const lights = [];
  scene.traverse((object) => {
    if (object.isLight) lights.push({ light: object, intensity: object.intensity, color: object.color.clone() });
  });
  const { backgroundIntensity, environmentIntensity } = scene;
  const fog = scene.fog?.color.clone();

  const apply = () => {
    const strength = DULL + (1 - DULL) * life.overall;
    for (const { light, intensity, color } of lights) {
      light.intensity = intensity * strength;
      if (light.isDirectionalLight) light.color.lerpColors(OVERCAST, color, life.overall);
    }
    scene.environmentIntensity = environmentIntensity * strength;
    // Le brouillard suit le ciel, sinon une ligne apparaît à l'horizon.
    scene.backgroundIntensity = backgroundIntensity * strength;
    scene.fog?.color.copy(fog).multiplyScalar(strength);
  };
  return { update({ changed }) { if (changed) apply(); } };
}
