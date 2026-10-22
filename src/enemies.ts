import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const chassisMaterial = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.45,
  metalness: 0.42,
});
const lightMaterial = new T.MeshStandardMaterial({
  color: 0xff694f,
  emissive: 0xff5139,
  emissiveIntensity: 3,
  roughness: 0.25,
});
const block = new RoundedBoxGeometry(1, 1, 1, 2, 0.12);
const orb = new T.SphereGeometry(1, 20, 12);
const pipe = new T.CylinderGeometry(1, 1, 1, 16);
const prototypes = new Map<number, T.Group>();

/** Consolidated, bevelled machine silhouettes. Two draw calls per regular enemy. */
function build(kind: number) {
  const armor: T.BufferGeometry[] = [],
    lights: T.BufferGeometry[] = [];
  const ivory = 0xb5beb4,
    dark = 0x17242c,
    metal = 0x53616b,
    orange = 0xb6703b;
  function part(
    geometry: T.BufferGeometry,
    position: number[],
    scale: number[],
    color: number,
    emissive = false,
    rotation?: T.Euler,
  ) {
    const matrix = new T.Matrix4().compose(
      new T.Vector3(...(position as [number, number, number])),
      new T.Quaternion().setFromEuler(rotation ?? new T.Euler()),
      new T.Vector3(...(scale as [number, number, number])),
    );
    const g = (
        geometry.index ? geometry.toNonIndexed() : geometry.clone()
      ).applyMatrix4(matrix),
      count = g.getAttribute("position").count;
    const colors = new Float32Array(count * 3),
      c = new T.Color(color);
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    (emissive ? lights : armor).push(g);
  }
  const boss = kind === 3;
  if (kind === 0) {
    part(block, [0, 0.8, 0], [0.88, 0.45, 1.05], ivory);
    part(block, [0, 0.6, 0], [0.66, 0.32, 0.84], dark);
    for (const s of [-1, 1]) {
      part(block, [s * 0.62, 0.7, -0.1], [0.27, 0.3, 1.1], metal);
      part(pipe, [s * 0.62, 0.52, 0.22], [0.15, 0.18, 0.15], dark);
      part(block, [s * 0.44, 0.92, 0.16], [0.11, 0.08, 0.65], orange);
    }
    part(orb, [0, 0.77, 0.51], [0.25, 0.17, 0.12], dark);
    part(orb, [0, 0.78, 0.61], [0.11, 0.09, 0.035], 0xffffff, true);
  } else if (kind === 1) {
    part(orb, [0, 0.86, 0], [0.38, 0.31, 0.65], metal);
    part(block, [0, 1.04, -0.12], [0.37, 0.16, 0.68], ivory);
    for (const s of [-1, 1]) {
      part(
        block,
        [s * 0.55, 0.83, -0.22],
        [0.65, 0.13, 0.45],
        ivory,
        false,
        new T.Euler(0, s * -0.35, s * 0.13),
      );
      part(pipe, [s * 0.7, 0.72, -0.25], [0.17, 0.16, 0.17], dark);
      part(pipe, [s * 0.7, 0.6, -0.25], [0.1, 0.02, 0.1], 0xffffff, true);
    }
    part(block, [0, 0.88, 0.59], [0.26, 0.1, 0.14], 0xffffff, true);
  } else if (kind === 2) {
    part(pipe, [0, 0.72, 0], [0.68, 0.45, 0.68], metal);
    part(pipe, [0, 0.99, 0], [0.55, 0.24, 0.55], ivory);
    part(block, [0, 0.95, 0.59], [0.38, 0.3, 0.68], dark);
    part(block, [0, 1, 0.94], [0.2, 0.12, 0.07], 0xffffff, true);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      part(
        block,
        [Math.cos(a) * 0.68, 0.45, Math.sin(a) * 0.68],
        [0.32, 0.32, 0.5],
        ivory,
        false,
        new T.Euler(0, -a + Math.PI / 2, 0),
      );
    }
    for (const s of [-1, 1]) {
      part(pipe, [s * 0.43, 1.22, -0.2], [0.16, 0.4, 0.16], orange);
      part(pipe, [s * 0.43, 1.44, -0.2], [0.095, 0.03, 0.095], 0xffffff, true);
    }
  } else {
    part(orb, [0, 1.8, 0], [1.18, 1.02, 1.18], dark);
    part(pipe, [0, 1.5, 0], [1.32, 0.3, 1.32], metal);
    part(orb, [0, 1.83, 1.05], [0.76, 0.62, 0.25], ivory);
    part(orb, [0, 1.83, 1.27], [0.48, 0.4, 0.08], dark);
    part(orb, [0, 1.83, 1.35], [0.28, 0.28, 0.04], 0xffffff, true);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      part(
        block,
        [Math.cos(a) * 1.63, 1.4, Math.sin(a) * 1.63],
        [0.95, 0.3, 0.48],
        ivory,
        false,
        new T.Euler(0, -a, 0),
      );
      part(
        pipe,
        [Math.cos(a) * 2.0, 1.1, Math.sin(a) * 2.0],
        [0.28, 0.35, 0.28],
        dark,
      );
      part(
        pipe,
        [Math.cos(a) * 2.0, 0.89, Math.sin(a) * 2.0],
        [0.2, 0.03, 0.2],
        0xffffff,
        true,
      );
    }
    for (const s of [-1, 1])
      part(
        block,
        [s * 0.9, 2.3, -0.3],
        [0.22, 1.0, 0.6],
        orange,
        false,
        new T.Euler(0, 0, s * -0.3),
      );
  }
  const group = new T.Group(),
    geometry = mergeGeometries(armor),
    glowGeometry = mergeGeometries(lights);
  const body = new T.Mesh(geometry, chassisMaterial);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body, new T.Mesh(glowGeometry, lightMaterial));
  armor.forEach((g) => g.dispose());
  lights.forEach((g) => g.dispose());
  if (boss) {
    const halo = new T.Mesh(
      new T.TorusGeometry(1.65, 0.035, 6, 64),
      lightMaterial,
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 2.5;
    group.add(halo);
    group.userData.halo = halo;
  }
  return group;
}
export function enemyVisual(kind: number) {
  if (!prototypes.has(kind)) prototypes.set(kind, build(kind));
  const copy = prototypes.get(kind)!.clone(true),
    body = copy.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
  body.material = body.material.clone();
  body.material.emissive.setHex(0xdffbf0);
  body.material.emissiveIntensity = 0;
  copy.userData.body = body;
  if (kind === 3) copy.userData.halo = copy.children[2];
  return copy;
}
export function disposeEnemyVisual(group: T.Group) {
  const body = group.userData.body as
    | T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
    | undefined;
  body?.material.dispose();
}
