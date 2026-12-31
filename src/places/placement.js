// Pour décrire les taches d'un contrat, dans n'importe quel lieu.

/** Direction vers laquelle un mur est tourné. */
export const FACING = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };

/** Tache contre une surface verticale. `facing` : une direction de FACING, ou un angle en radians. */
export const onWall = (type, facing, x, y, z, size, tag) =>
  ({ type, size, position: [x, y, z], angle: FACING[facing] ?? facing, tag });

/** Crée le raccourci `floor(type, x, z, size)` d'un lieu, à partir de sa hauteur de sol. */
export const floorOn = (groundHeight) => (type, x, z, size) =>
  ({ type, size, position: [x, groundHeight(x, z), z], floor: true });

/** Mot d'un graffiti et couleur de sa peinture. Lettres possibles : `LETTERS` dans stainTypes/graffiti.js. */
export const tag = (text, ...paint) => ({ text, paint });

/** Rend une tache tenace : son outil doit être amélioré à ce niveau (voir upgrades/toughStains.js). */
export const tough = (level, stain) => ({ ...stain, level });
