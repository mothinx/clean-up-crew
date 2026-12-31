// Emplacement des zones de déchets. Sans import, pour servir aussi au décor de la rue.
export const ZONE_SIZE = { width: 3.5, depth: 1.8 };

// (x, z) : milieu du dos, contre un mur. `angle` : direction vers laquelle elle s'ouvre (0 = +Z).
export const ZONES = [
  { x: -24, z: -8, angle: Math.PI / 2 },
  { x: 9.5, z: 9.8, angle: -Math.PI / 2 },
  { x: 24, z: -8.5, angle: -Math.PI / 2 },
];

/** Vrai si ce point du sol est sur une dalle, avec un peu de marge : rien ne doit y pousser. */
export function inWasteZone(x, z, zones = ZONES, margin = 0.12) {
  return zones.some((zone) => {
    const dx = x - zone.x;
    const dz = z - zone.z;
    const across = dx * Math.cos(zone.angle) - dz * Math.sin(zone.angle);
    const out = dx * Math.sin(zone.angle) + dz * Math.cos(zone.angle);
    return Math.abs(across) < ZONE_SIZE.width / 2 + margin && out > -margin && out < ZONE_SIZE.depth + margin;
  });
}
