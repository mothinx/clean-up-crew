/** Une flèche guide le joueur quand il reste au plus ce nombre de choses à trouver. */
export const FINDER_FROM = 3;

/** Distance et direction de la position la plus proche. Angle à l'écran : 0 = devant, positif = à droite. */
export function nearest(camera, positions) {
  let best = { distance: Infinity };
  for (const position of positions) {
    const dx = position.x - camera.position.x;
    const dz = position.z - camera.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < best.distance) best = { distance, angle: Math.atan2(dx, -dz) + camera.rotation.y };
  }
  return best;
}
