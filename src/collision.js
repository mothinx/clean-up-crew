const overlaps = (box, x, z, radius) =>
  x > box.minX - radius && x < box.maxX + radius && z > box.minZ - radius && z < box.maxZ + radius;

/** Déplace un joueur (vu de dessus) en glissant le long des obstacles. */
export function moveWithCollisions(position, dx, dz, radius, boxes) {
  const x = position.x + dx;
  if (!boxes.some((box) => overlaps(box, x, position.z, radius))) position.x = x;
  const z = position.z + dz;
  if (!boxes.some((box) => overlaps(box, position.x, z, radius))) position.z = z;
}
