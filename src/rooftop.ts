import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function concrete() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(512, 512);
  let seed = 0xabc123;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < image.data.length; i += 4) {
    const value = 42 + random() * 13;
    image.data[i] = value;
    image.data[i + 1] = value + 9;
    image.data[i + 2] = value + 11;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  for (let i = 0; i < 55; i++) {
    ctx.strokeStyle = `rgba(14,21,23,${0.08 + random() * 0.12})`;
    ctx.lineWidth = 0.5 + random();
    let x = random() * 512,
      y = random() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let j = 0; j < 6; j++) {
      x += (random() - 0.4) * 18;
      y += random() * 19;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(9, 9);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return new T.MeshStandardMaterial({
    map: texture,
    roughness: 0.84,
    metalness: 0.12,
  });
}

/** Rooftop dressing is batched by material, rather than hundreds of separate draw calls. */
export function dressRooftop(
  scene: T.Scene,
  vents: { x: number; z: number; w: number; d: number }[],
) {
  const pieces = new Map<string, T.BufferGeometry[]>();
  const materials: Record<string, T.Material> = {
    metal: new T.MeshStandardMaterial({
      color: 0x6f7b7b,
      roughness: 0.58,
      metalness: 0.55,
    }),
    ink: new T.MeshStandardMaterial({
      color: 0x172027,
      roughness: 0.7,
      metalness: 0.25,
    }),
    rust: new T.MeshStandardMaterial({
      color: 0x9a5235,
      roughness: 0.85,
      metalness: 0.2,
    }),
    amber: new T.MeshStandardMaterial({ color: 0xc49a50, roughness: 0.76 }),
    cream: new T.MeshStandardMaterial({ color: 0xb4bdb3, roughness: 0.7 }),
    lit: new T.MeshStandardMaterial({
      color: 0xffb574,
      emissive: 0xffa051,
      emissiveIntensity: 2.8,
    }),
    blue: new T.MeshStandardMaterial({
      color: 0x79bbce,
      emissive: 0x55acc9,
      emissiveIntensity: 2,
    }),
  };
  const box = new RoundedBoxGeometry(1, 1, 1, 2, 0.08),
    pipe = new T.CylinderGeometry(1, 1, 1, 16),
    torus = new T.TorusGeometry(1, 0.045, 5, 32);
  function part(
    g: T.BufferGeometry,
    material: string,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy = sx,
    sz = sx,
    rotate = new T.Euler(),
  ) {
    const matrix = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(rotate),
      new T.Vector3(sx, sy, sz),
    );
    if (!pieces.has(material)) pieces.set(material, []);
    pieces
      .get(material)!
      .push((g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(matrix));
  }
  // Fan guards, folded sheet-metal seams, valves, electrical looms and fasteners.
  for (const o of vents) {
    for (let i = 0; i < 9; i++)
      part(
        box,
        "ink",
        o.x - o.w * 0.4 + i * o.w * 0.1,
        0.73,
        o.z + o.d * 0.51,
        0.035,
        0.65,
        0.025,
      );
    part(
      torus,
      "metal",
      o.x,
      1.66,
      o.z,
      0.78,
      0.78,
      0.78,
      new T.Euler(-Math.PI / 2, 0, 0),
    );
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 4;
      part(
        box,
        "metal",
        o.x,
        1.68,
        o.z,
        1.55,
        0.025,
        0.027,
        new T.Euler(0, a, 0),
      );
    }
    for (const side of [-1, 1]) {
      part(
        box,
        "ink",
        o.x + side * o.w * 0.4,
        0.13,
        o.z,
        0.19,
        0.16,
        o.d + 0.3,
      );
      part(
        box,
        "metal",
        o.x + side * o.w * 0.4,
        0.14,
        o.z + 0.5,
        0.36,
        0.05,
        0.16,
      );
    }
    part(box, "amber", o.x + o.w * 0.25, 1.46, o.z + 0.1, 0.45, 0.02, 0.65);
    part(box, "ink", o.x + o.w * 0.25, 1.48, o.z + 0.1, 0.28, 0.01, 0.05);
    part(box, "metal", o.x + o.w / 2 - 0.1, 1.05, o.z, 0.24, 0.32, 0.5);
    part(box, "lit", o.x + o.w / 2 + 0.03, 1.05, o.z, 0.025, 0.05, 0.18);
    part(pipe, "rust", o.x - 0.7, 1.62, o.z - 0.5, 0.12, 0.4, 0.12);
    part(pipe, "metal", o.x - 0.7, 1.84, o.z - 0.5, 0.19, 0.07, 0.19);
  }
  // Fixed perimeter lights and cable trays never intrude on the playable collision area.
  for (const x of [-25.5, 25.5])
    for (let z = -16; z <= 16; z += 8) {
      part(box, "ink", x, 0.65, z, 0.36, 0.9, 0.45);
      part(box, "lit", x + (x < 0 ? 0.2 : -0.2), 0.78, z, 0.06, 0.25, 0.3);
    }
  for (const z of [-20.6, 20.6]) {
    part(box, "ink", 0, 0.24, z, 50, 0.18, 0.15);
    for (let x = -24; x < 25; x += 3)
      part(box, "metal", x, 0.25, z, 0.08, 0.25, 0.3);
  }
  // Water storage, access hatch and boxed ductwork belong to the surrounding buildings.
  for (const [x, z] of [
    [-31, -12],
    [32, 17],
  ]) {
    part(pipe, "ink", x, -5, z, 3.4, 1.1, 3.4);
    part(pipe, "rust", x, -1.8, z, 2.8, 5.6, 2.8);
    for (const y of [-3.8, 0]) part(pipe, "metal", x, y, z, 2.87, 0.15, 2.87);
    part(pipe, "ink", x, 1.2, z, 2.98, 0.35, 2.98);
    for (const side of [-1, 1])
      part(box, "metal", x + side * 2.3, -6, z, 0.16, 6, 0.16);
  }
  const brand = new T.TextureLoader().load("/brand/society-wordmark.webp");
  brand.colorSpace = T.SRGBColorSpace;
  const graffiti = new T.Mesh(
    new T.PlaneGeometry(8, 2.65),
    new T.MeshBasicMaterial({
      map: brand,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  graffiti.rotation.x = -Math.PI / 2;
  graffiti.position.set(0, 0.042, 3.4);
  scene.add(graffiti);
  // Narrow drain channels give the floor readable scale and worn industrial character.
  for (const x of [-20.5, 20.5]) {
    part(box, "ink", x, 0.025, 0, 0.32, 0.025, 36);
    for (let z = -18; z < 18; z += 0.3)
      part(box, "metal", x, 0.043, z, 0.27, 0.02, 0.025);
  }
  for (const [name, geometry] of pieces) {
    const merged = mergeGeometries(geometry),
      object = new T.Mesh(merged, materials[name]);
    object.castShadow = true;
    object.receiveShadow = true;
    scene.add(object);
    geometry.forEach((g) => g.dispose());
  }
  box.dispose();
  pipe.dispose();
  torus.dispose();
}
