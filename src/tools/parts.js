import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Briques de construction des outils : pièces, couleurs, fusion.
export const YELLOW = 0xf0b014;
export const STEEL = 0xc3c8cc;
const HANDLE_LENGTH = 2.8;

/** Colorie les sommets. `shade(x, y, z)` peut éclaircir ou salir la couleur selon la position. */
export function tint(geometry, color, shade = () => 1) {
  const { r, g, b } = new THREE.Color(color);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const light = shade(position.getX(i), position.getY(i), position.getZ(i));
    colors.set([r * light, g * light, b * light], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

export function scaleUv(geometry, u, v) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  return geometry;
}

/** Pièce tournée autour de l'axe Y. `points` : paires [hauteur, rayon]. */
export const turned = (points, segments = 20) =>
  new THREE.LatheGeometry(points.map(([y, radius]) => new THREE.Vector2(radius, y)), segments);

/** Même chose le long de -Z, vers l'avant de l'outil. */
export const turnedForward = (points, segments) => turned(points, segments).rotateX(-Math.PI / 2);

export const tube = (points, radius, segments, sides) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), segments, radius, sides);

/** Silhouette vue de profil (avant, haut) épaissie et arrondie, centrée sur X. */
export function profile(points, thickness, bevel) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  shape.splineThru(points.slice(1).concat([points[0]]).map(([x, y]) => new THREE.Vector2(x, y)));
  const depth = thickness - bevel * 2;
  return new THREE.ExtrudeGeometry(shape, {
    depth, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 5,
  }).translate(0, 0, -depth / 2).rotateY(Math.PI / 2);
}

/** Fusionne les pièces d'une même matière : un seul draw call par matière. */
export function merged(material, geometries) {
  return new THREE.Mesh(mergeGeometries(geometries.map((g) => (g.index ? g.toNonIndexed() : g))), material);
}

/** Manche articulé sur la tête, à la hauteur `joint`. La vue le tourne vers la main. */
export function buildHandle(joint, meshes) {
  const handle = new THREE.Group();
  handle.position.y = joint;
  handle.add(...meshes);
  return handle;
}

export const rod = (from, radius, repeat) =>
  scaleUv(turned([[from, radius], [HANDLE_LENGTH, radius]], 18), 1, repeat);
