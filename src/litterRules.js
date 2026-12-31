// Règles du ramassage, sans affichage : ce que le joueur vise et ce qui le lui cache.

/** Vrai si un obstacle (vu de dessus) coupe le segment qui va de `from` à `to`. */
export function isBlocked(from, to, boxes) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  return boxes.some((box) => {
    let enter = 0;
    let exit = 1;
    for (const [start, delta, min, max] of [[from.x, dx, box.minX, box.maxX], [from.z, dz, box.minZ, box.maxZ]]) {
      if (delta === 0) {
        if (start <= min || start >= max) return false;
        continue;
      }
      const a = (min - start) / delta;
      const b = (max - start) / delta;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
    }
    return enter < exit;
  });
}

/**
 * Cible la plus proche du centre de l'écran, ou null.
 * `direction` est de longueur 1. Chaque cible a une `position` et un `radius` de tolérance :
 * les petits objets se visent sans précision au pixel près.
 */
export function findTarget(eye, direction, targets, reach, boxes) {
  let best = null;
  let bestScore = 1;
  for (const target of targets) {
    const x = target.position.x - eye.x;
    const y = target.position.y - eye.y;
    const z = target.position.z - eye.z;
    const along = x * direction.x + y * direction.y + z * direction.z;
    const squared = x * x + y * y + z * z;
    if (along <= 0 || squared > reach * reach) continue;
    const score = Math.sqrt(Math.max(0, squared - along * along)) / target.radius;
    if (score >= bestScore || isBlocked(eye, target.position, boxes)) continue;
    best = target;
    bestScore = score;
  }
  return best;
}
