// Mother Moth, the Lamp Eater, as a posed figure (see gfx/bossrig): a giant moth hovering over the street. Broad
// dusty wings, tan and umber with dark veins and a pale border, a great eyespot on every wing; a white fur ruff, a
// thick furry body, big black compound eyes, two feathery antennae, thin legs dangling, and a lamp she has eaten
// glowing through the segments of her belly. Phase two: the eyespots open into real eyes and burn. Drawing only.
import type { Pix } from "./pixel";
import { Rig } from "./rig";
import { FW, FH, FCX, FGY, blender, ease, rnd, hex2, type Figure, type Pose } from "./figure";

const BASE: Pose = {
  bob: 0, lean: 0, // hover height, body pitch (forward positive)
  wa: 0.9, wb: 0.7, ws: 1, // wings: near and far angle (0 straight up, PI/2 straight back), spread
  cu: 0, ant: 0, lamp: 0.4, eye: 0, // belly curl, antennae (forward positive), the lamp in the belly, wing eyes open
  ring: 0, lance: 0, gust: 0, moon: 0, fall: 0, swarm: 0, rays: 0, scales: 0.3, seed: 0, // what she sheds and casts
};
const mix = blender(BASE);

const flap = (p: number, lo = 0.15, hi = 1.75) => (lo + hi) / 2 - ((hi - lo) / 2) * Math.cos(p);
const HIGH: Pose = { wa: -0.25, wb: -0.4, ws: 1.05, lean: -0.15, bob: -4, scales: 1, ant: -0.2 };
const DOWN: Pose = { wa: 2.1, wb: 1.95, ws: 0.9, lean: 0.12, bob: 3, scales: 1 };
const GLOW: Pose = { cu: 1, lamp: 1, ant: 0.5, lean: 0.2, wa: 1.2, wb: 1, ws: 0.9 };
const BACK: Pose = { wa: 1.85, wb: 1.7, ws: 1.1, lean: -0.2, bob: -2, ant: -0.3 };
const CLAP: Pose = { wa: -0.55, wb: -0.7, ws: 1.1, lean: 0.22, bob: 2, ant: 0.4 };
const RISE: Pose = { bob: -22, wa: 0.2, wb: 0.05, ws: 1.15, lean: -0.1, lamp: 0.8 };
const SHAKE: Pose = { ws: 0.8, wa: 1.2, wb: 1.0, lean: 0.05, scales: 1 };
const SPREAD: Pose = { wa: 0.55, wb: 0.35, ws: 1.2, eye: 1, lean: -0.05, bob: -3, ant: -0.1 };

const ANIMS: Figure["anims"] = {
  idle: { n: 8, fps: 9, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2; return { wa: flap(p), wb: flap(p - 0.5) - 0.15, bob: Math.round(-2 * Math.cos(p)), ant: 0.1 * Math.sin(p), lamp: 0.4 + 0.15 * Math.sin(p * 2), seed: i }; } },
  walk: { n: 8, fps: 12, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2; return { wa: flap(p, 0.05, 1.95), wb: flap(p - 0.5, 0.05, 1.95) - 0.15, bob: Math.round(-2.4 * Math.cos(p)), lean: 0.16, ant: -0.15, seed: i }; } },
  // 0 Dust Rings: both wings go up and hold, shedding dust; one deep beat and the dust rolls out in rings.
  wind0: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, HIGH, ease(i / 4)) : { ...HIGH, wa: -0.25 - (i % 2) * 0.06, seed: i }) },
  rel0: { n: 8, fps: 13, at: (i) => ({ ...(i < 3 ? DOWN : mix(DOWN, {}, ease((i - 2) / 5))), ring: i < 7 ? (i + 1) / 7 : 0, seed: i }) },
  // 1 Lamp Lances: she curls her belly forward, the lamp in it flares; lances of light shoot out of it.
  wind1: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, GLOW, ease(i / 4)) : { ...GLOW, lamp: 1, cu: 1 + (i % 2) * 0.05, seed: i }) },
  rel1: { n: 7, fps: 13, at: (i) => ({ ...(i < 3 ? GLOW : mix(GLOW, {}, ease((i - 2) / 4))), lance: i < 5 ? 1 - i / 6 : 0, seed: i }) },
  // 2 Wing Gust: the wings go far back; she claps them forward and a gust of scales blows out.
  wind2: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, BACK, ease(i / 4)) : { ...BACK, wa: 1.85 + (i % 2) * 0.05, seed: i }) },
  rel2: { n: 7, fps: 14, at: (i) => ([
    { ...CLAP, gust: 1 }, { ...CLAP, gust: 0.8, seed: 1 }, { ...CLAP, gust: 0.6, seed: 2 }, { ...mix(CLAP, {}, 0.35), gust: 0.4, seed: 3 },
    { ...mix(CLAP, {}, 0.6), gust: 0.2 }, mix(CLAP, {}, 0.85), {} ] as Pose[])[i] },
  // 3 Moonfall (phase two): she rises with the wings spread and a pale moon swells above her; it breaks and falls.
  wind3: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, RISE, ease(i / 4)), moon: 0.6 * ease(i / 4) } : { ...RISE, moon: 0.65 + (i % 2) * 0.08, seed: i }) },
  rel3: { n: 8, fps: 12, at: (i) => ({ ...mix(RISE, {}, i < 3 ? 0 : ease((i - 2) / 5)), moon: i < 2 ? 1 : 0, fall: i >= 2 ? 1 : 0, scales: 1, seed: i }) },
  // 4 Swarm (phase two): she shudders and little moths pour off her wings and spiral out.
  wind4: { n: 7, fps: 13, hold: 5, at: (i) => (i < 5 ? { ...mix({}, SHAKE, ease(i / 4)), swarm: 0.4 * ease(i / 4), bob: i % 2 } : { ...SHAKE, wa: 1.2 + (i % 2) * 0.3, swarm: 0.45, bob: i % 2, seed: i }) },
  rel4: { n: 8, fps: 13, at: (i) => { const p = (i / 8) * Math.PI * 2; return { ...mix(SHAKE, {}, ease(i / 7)), wa: flap(p * 2), wb: flap(p * 2 - 0.5), swarm: 1 - i / 9, seed: i }; } },
  // 5 Eyes Open (phase two): the wings spread flat towards you and every eyespot stares; rays out of them.
  wind5: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, SPREAD, ease(i / 4)) : { ...SPREAD, ws: 1.2 + (i % 2) * 0.04, seed: i }) },
  rel5: { n: 7, fps: 12, at: (i) => ({ ...(i < 4 ? SPREAD : mix(SPREAD, {}, ease((i - 3) / 3))), rays: i < 5 ? 1 - i / 6 : 0, seed: i }) },
  // The phase change: she folds up, shivers, then throws the wings open and the eyes on them open.
  shift: { n: 10, fps: 8, hold: 8, at: (i) => ([
    { wa: 1.9, wb: 1.8, ws: 0.6 }, { wa: 1.9, wb: 1.8, ws: 0.6, bob: 1, scales: 1, seed: 1 }, { wa: 1.85, wb: 1.75, ws: 0.6, bob: -1, scales: 1, seed: 2 },
    { ...mix({ wa: 1.9, wb: 1.8, ws: 0.6 }, SPREAD, 0.4), eye: 0.2, seed: 3 }, { ...mix({ wa: 1.9, wb: 1.8, ws: 0.6 }, SPREAD, 0.8), eye: 0.5, seed: 4 },
    { ...SPREAD, eye: 0.8, seed: 5 }, { ...SPREAD, eye: 1, rays: 0.6, seed: 6 }, { ...SPREAD, eye: 1, rays: 0.3, seed: 7 },
    { ...SPREAD, eye: 1, seed: 8 }, { ...SPREAD, eye: 1, seed: 9 } ] as Pose[])[i] },
};

function paint(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX + 2; g.oy = FGY - 4;
  const WING = g.mat(["#1e160e", "#342618", "#4e3a24", "#6a5034", "#8a6c48", "#ac8e66", "#d0b48e"]);
  const DARKW = g.mat(["#140e0a", "#22180e", "#342416", "#483420", "#5e462c", "#78603e", "#98805a"]);
  const PALEW = g.mat(["#4a3e2c", "#64563e", "#807054", "#9e8e6e", "#bcac8a", "#d8caa8", "#f2e8cc"]);
  const FUR = g.mat(["#3a2c1c", "#54402a", "#705838", "#8e744c", "#ae9266", "#ccb28a", "#e8d4b0"]);
  const ROSE = g.mat(["#2a1010", "#46201a", "#683226", "#8a4a34", "#ac6648", "#cc8a64", "#eab48e"]);
  const RUFF = g.mat(["#6a6254", "#8a8270", "#aaa28e", "#c6c0ac", "#dedac8", "#f0ecde", "#ffffff"]);
  const EYE = g.mat(["#06040a", "#0c0a12", "#16121c", "#201a28", "#2e2638", "#40364e", "#8a7ea0"], 3);
  const C = [0, -84], ct = Math.cos(P.lean), st = Math.sin(P.lean);
  // She is drawn a third bigger than her sketch coordinates, round the middle of her body.
  const S = 1.32, CY = -76;
  const F = (x: number, y: number) => { const dx = (x - C[0]) * S, dy = (y - C[1]) * S; return [C[0] + dx * ct - dy * st, CY + dx * st + dy * ct + P.bob]; };
  const blobT = (x: number, y: number, rx: number, ry: number, m: number, round = 1) => { const a = F(x, y); g.blob(a[0], a[1], rx * S, ry * S, m, P.lean, round); };
  const eye = Math.max(P.eye, rage ? 1 : 0);

  // A wing: forewing and hindwing drawn in the wing's own frame (u out along the leading edge, v towards the
  // trailing edge), turned to its angle and shortened by the spread so a beat shows it edge on.
  const wing = (rx: number, ry: number, a: number, far: boolean) => {
    const d = [-Math.sin(a), -Math.cos(a)], n = [d[1], -d[0]], s = P.ws * (far ? 0.92 : 1), root = F(rx, ry);
    const W = (u: number, v: number) => [root[0] + (d[0] * u * s + n[0] * v) * S, root[1] + (d[1] * u * s + n[1] * v) * S];
    g.bias = far ? -0.18 : 0;
    // hindwing first, under the forewing
    g.begin(far ? 1 : 8.4);
    g.slab([W(0, 3), W(26, 8), W(34, 20), W(28, 32), W(12, 30), W(2, 16)], ROSE, 3);
    for (let k = 0; k < 14; k++) { const t = k / 13, q = W(4 + t * 26, 8 + Math.sin(t * Math.PI) * 18); g.px(q[0], q[1], { tone: -0.2, own: true }); } // a dark band in the rose
    g.begin(far ? 1.2 : 8.6);
    g.slab([W(0, -3), W(40, -12), W(60, -13), W(62, -4), W(50, 12), W(26, 16), W(4, 10)], WING, 3);
    g.slab([W(0, -3), W(16, -6), W(18, 14), W(4, 10)], DARKW, 2); // the dark furry base of the wing
    // the pale border along the outer edges and the dark veins
    for (let k = 0; k <= 16; k++) { const t = k / 16, p = [58 + (62 - 58) * t * 2, -10 + 8 * t * 2]; if (t > 0.5) { p[0] = 62 - 12 * (t - 0.5) * 2; p[1] = -2 + 14 * (t - 0.5) * 2; } const q = W(p[0] - 2, p[1]); g.px(q[0], q[1], { mat: PALEW, own: true }); const r = W(p[0] - 3.5, p[1]); g.px(r[0], r[1], { mat: PALEW, own: true }); }
    // veins: fine dark lines fanning out from the base
    for (const [u, v] of [[56, -10], [60, -1], [48, 11], [30, 14]]) { const a = W(u * 0.2, v * 0.2 - 1.6), b = W(u * 0.92, v * 0.92); g.line(a[0], a[1], b[0], b[1], { tone: -0.2, own: true }); }
    // a dark outer band, a pale zigzag line inside it, a pale patch at the tip
    for (let k = 0; k < 40; k++) { const t = k / 39, u = 44 - t * 16 + (k % 4 < 2 ? 1.6 : -1.6), v = -11 + t * 26; const q = W(u, v), q1 = W(u + 1.4, v); g.px(q[0], q[1], { mat: PALEW, own: true }); g.px(q1[0], q1[1], { tone: -0.18, own: true }); const o = W(u + 5, v); g.px(o[0], o[1], { tone: -0.14, own: true }); }
    for (let k = 0; k < 10; k++) { const q = W(54 + rnd(k) * 5, -10 + rnd(k * 3) * 5); g.px(q[0], q[1], { mat: PALEW, own: true }); }
    // the eyespots: closed rings until phase two, then real eyes that stare and glow
    for (const [u, v, r] of [[36, 2, 5], [20, 20, 8]] as number[][]) {
      const c = W(u, v), rr = r * S * Math.min(1, 0.6 + s * 0.4);
      g.begin(far ? 1.3 : 8.8);
      g.disc(c[0], c[1], rr, { mat: PALEW, own: false, make: false });
      g.disc(c[0], c[1], rr - 1.2, { em: eye > 0.3 ? "#ffd25c" : "#2a1c10" });
      if (eye > 0.3) {
        const o = Math.min(1, (eye - 0.3) / 0.7), h = Math.max(0.6, (rr - 2.2) * o);
        g.disc(c[0], c[1], rr - 2.2, { em: "#ff7a1a" });
        for (let y = -Math.ceil(h); y <= Math.ceil(h); y++) g.px(c[0], c[1] + y, { em: "#16080a" }); // the slit pupil
        g.px(c[0] - 1, c[1] - 1, { em: "#fff6d0" });
        if (!far) g.lights.push({ x: c[0], y: c[1], z: 14, c: "#ffb03a", p: 0.35 * o, r: 30 });
      } else {
        // closed: a yellow ring, a black ring with a blue crescent, a clear centre
        g.disc(c[0], c[1], rr - 1.2, { em: "#e8b83a" }); g.disc(c[0], c[1], rr - 2.4, { em: "#16121f" });
        for (let k = 0; k < 8; k++) { const a = -2.6 + k * 0.22; g.px(c[0] + Math.cos(a) * (rr - 3), c[1] + Math.sin(a) * (rr - 3), { em: "#6aa8e8" }); }
        g.disc(c[0], c[1], Math.max(0.8, rr - 4.6), { em: "#c8b08a" }); g.px(c[0] - 1, c[1] - 1, { em: "#fff6e0" });
      }
    }
    g.bias = 0;
    return W;
  };

  // ---- back to front: the far wing, the legs, the belly, the body, the head, the near wing.
  wing(-2, -90, P.wb, true);
  // legs: three thin pairs dangling, the far ones darker
  for (const [k, far] of [[0, true], [1, true], [2, true], [0, false], [1, false], [2, false]] as [number, boolean][]) {
    g.bias = far ? -0.2 : 0; g.begin(far ? 2 : 7);
    const s = F(2 + k * 4 - (far ? 2 : 0), -76), kx = s[0] + (4 + k * 3) * S, ky = s[1] + 10 * S, fx = kx + (-2 + k * 2 + Math.sin(P.seed + k) * 1.2) * S, fy = ky + (12 - k * 2) * S;
    g.limb(s[0], s[1], kx, ky, 2, 1.5, FUR); g.limb(kx, ky, fx, fy, 1.5, 1, DARKW);
    g.px(fx + 1, fy + 1, { mat: DARKW, make: true });
  }
  g.bias = 0;
  // the belly: furry segments curling forward when the lamp flares, the lamp glowing between them
  g.begin(4);
  const seg = 6, segs: number[][] = [];
  for (let i = 0; i < seg; i++) {
    const t = i / (seg - 1), ang = 2.0 - P.cu * 0.9 * t, r = 8 + i * 6.4;
    const x = -6 + Math.cos(ang) * r * 0.9 - 2, y = -78 + Math.sin(ang) * r;
    segs.push([x, y]);
    blobT(x, y, 10.5 - i * 1.2, 8 - i * 0.7, FUR, 0.9);
  }
  for (let i = 1; i < seg; i++) { const [x, y] = segs[i], a = F(x, y - 5 + i * 0.6); for (let j = Math.round((-7 + i) * S); j <= Math.round((7 - i) * S); j++) { g.px(a[0] + j, a[1], { em: "#ffd25c" + hex2(120 + P.lamp * 135) }); g.px(a[0] + j, a[1] + 1, { em: "#ff9a3a" + hex2(60 + P.lamp * 120) }); } }
  { const a = F(segs[2][0], segs[2][1]); g.lights.push({ x: a[0], y: a[1], z: 16, c: "#ffe08a", p: 0.3 + P.lamp * 0.7, r: 40 + P.lamp * 30 }); }
  // the thorax and the ruff
  g.begin(5);
  blobT(0, -84, 13, 12, FUR);
  g.begin(5.4);
  for (let k = 0; k < 9; k++) { const a = -2.4 + k * 0.42; blobT(6 + Math.cos(a) * 8, -88 + Math.sin(a) * 7, 5, 4.6, RUFF); }
  // the head: furry, with big glossy compound eyes and feathery antennae
  g.begin(6);
  blobT(16, -92, 8.5, 7.5, FUR);
  // the face, set pixel by pixel (owner 17.11.: faces built from shapes never read): a great compound eye with
  // facets and a wet highlight, a fringe of fur over the brow, the curled proboscis under the chin.
  g.begin(6.4);
  { const e = F(20, -93).map(Math.round), RX = 5.6, RY = 6.2;
    for (let y = -7; y <= 7; y++) for (let x = -6; x <= 6; x++) {
      const d = Math.hypot((x + 0.5) / RX, (y + 0.5) / RY); if (d > 1) continue;
      let c = (x * 2 + y * 3 + 30) % 4 === 0 ? "#3a3050" : (x + y * 2 + 30) % 5 === 0 ? "#241e30" : "#16121e"; // facets
      if (d > 0.84) c = "#06040a"; // the rim
      else if (rage && Math.hypot(x - 1, y - 1) < 2.6) c = Math.hypot(x - 1, y - 1) < 1.3 ? "#ffe08a" : "#ff7a1a";
      else if (Math.hypot(x + 2.2, y + 3) < 1.6) c = "#f0ecff"; // the highlight
      else if (Math.hypot(x + 2.2, y + 3) < 2.8 && x + y < -3) c = "#8a80b0";
      g.px(e[0] + x, e[1] + y, { em: c });
    }
    if (rage) g.lights.push({ x: e[0] + 1, y: e[1] + 1, z: 16, c: "#ff7a1a", p: 0.35, r: 20 });
    // the fringe of fur over the eye
    const h = F(14, -99).map(Math.round);
    for (const [dx, dy, c] of [[-4, 1, 0], [-3, 0, 1], [-2, -1, 0], [-1, 0, 1], [0, -1, 1], [1, -2, 0], [2, -1, 1], [3, -1, 0], [4, 0, 1], [5, 0, 0], [6, 1, 1], [7, 1, 0], [-2, 1, 1], [1, 0, 0], [4, 1, 0]] as number[][])
      g.px(h[0] + dx, h[1] + dy, { em: c ? "#e8d4b0" : "#ccb28a" });
    // the proboscis, curled up like a watch spring
    const p = F(21, -85).map(Math.round);
    for (const [dx, dy] of [[0, 0], [1, 1], [1, 2], [0, 3], [-1, 3], [-2, 2], [-2, 1], [-1, 0], [2, 0], [2, -1]] as number[][]) g.px(p[0] + dx, p[1] + dy, { em: "#5e462c" }); }
  g.begin(6.6);
  for (const [k, ox] of [[0, 0], [1, -4]] as number[][]) {
    const s = F(18 + ox, -98), a0 = -1.9 + P.ant + k * -0.25;
    let x = s[0], y = s[1], a = a0;
    for (let j = 0; j < 30; j++) {
      a += 0.022; x += Math.cos(a); y += Math.sin(a);
      g.px(x, y, { mat: k ? DARKW : FUR, make: true });
      if (j > 3 && j % 2 === 0) { const L = Math.sin((j / 30) * Math.PI) * 5; for (let q = 1; q <= L; q++) { g.px(x + Math.cos(a + 1.9) * q, y + Math.sin(a + 1.9) * q, { mat: k ? DARKW : FUR, make: true }); g.px(x + Math.cos(a - 1.9) * q, y + Math.sin(a - 1.9) * q, { mat: k ? DARKW : FUR, make: true }); } }
    }
  }
  // ---- the near wing.
  const Wn = wing(0, -92, P.wa, false);

  // ---- what she sheds and casts.
  if (P.scales > 0) for (let k = 0; k < 14; k++) {
    // wing dust drifting down
    const q = Wn(10 + rnd(k * 3) * 50, -6 + rnd(k * 7) * 30), fall = ((P.seed * 3 + k * 5) % 16) * P.scales;
    g.px(q[0] + Math.sin(k + P.seed) * 2, q[1] + fall, { em: (k % 3 ? "#d8c098" : "#fff0c8") + hex2(200 * P.scales * (1 - fall / 20)), air: true });
  }
  if (P.ring > 0) for (let k = 0; k < 2; k++) {
    // Dust Rings: rings of glittering dust rolling out along the ground
    const r = 20 + P.ring * 70 - k * 22; if (r < 8) continue;
    for (let j = 0; j < 60; j++) { const a = (j / 60) * Math.PI * 2; g.px(Math.cos(a) * r, -4 + Math.sin(a) * r * 0.3, { em: (j % 3 ? "#d8c098" : "#fff0c8") + hex2(220 * (1 - P.ring * 0.7)), air: true }); }
  }
  if (P.lance > 0) for (let k = 0; k < 3; k++) {
    // Lamp Lances: shafts of lamp light out of the belly
    const s = F(segs[2][0], segs[2][1]), a = 0.25 + (k - 1) * 0.35, len = 150;
    for (let j = 8; j < len; j++) for (let w = -1; w <= 1; w++) g.px(s[0] + Math.cos(a) * j - Math.sin(a) * w, s[1] + Math.sin(a) * j + Math.cos(a) * w, { em: (w === 0 ? "#fffbe8" : "#ffd25c") + hex2(255 * P.lance * (1 - j / len * 0.6)), air: true });
  }
  if (P.gust > 0) for (let k = 0; k < 8; k++) {
    // Wing Gust: arcs of beaten air with scales in them
    const r0 = 34 + (1 - P.gust) * 60 + k * 7, y0 = -120 + k * 10;
    for (let j = 0; j < 22; j++) { const a = -0.55 + (j / 21) * 1.1; g.px(24 + Math.cos(a) * r0, y0 + Math.sin(a) * r0 * 0.5 + 18, { em: (k % 2 ? "#fff0c8" : "#d8c098") + hex2(170 * P.gust * (1 - Math.abs(j - 10.5) / 11)), air: true }); }
  }
  if (P.moon > 0) {
    // Moonfall: a pale moon swelling over her
    const cx = 10, cy = -150 - P.bob * 0.3, r = 6 + P.moon * 9;
    g.disc(cx, cy, r + 3, { em: "#fff0c840", air: true }); g.disc(cx, cy, r, { em: "#fff6dc", air: true }); g.disc(cx + 3, cy - 2, r * 0.3, { em: "#e8dcc0", air: true }); g.disc(cx - 4, cy + 3, r * 0.2, { em: "#e8dcc0", air: true });
    g.lights.push({ x: cx, y: cy, z: 30, c: "#fff0c8", p: 0.6 * P.moon, r: 90 });
  }
  if (P.fall > 0) for (let k = 0; k < 6; k++) {
    const x = -60 + k * 24 + rnd(k) * 10, y = -150 + ((P.seed * 18 + k * 23) % 150);
    g.disc(x, y, 3, { em: "#fff6dc", air: true }); for (let j = 1; j < 10; j++) g.px(x, y - j * 1.5, { em: "#fff0c8" + hex2(200 - j * 20), air: true });
  }
  if (P.swarm > 0) for (let k = 0; k < 12; k++) {
    // Swarm: little moths spiralling off her
    const a = P.seed * 0.9 + k * 0.52, r = 20 + k * 6 * P.swarm + P.swarm * 20, x = Math.cos(a) * r + 4, y = -84 + Math.sin(a) * r * 0.6 + P.bob;
    const fl = (P.seed + k) % 2 ? 2 : 1;
    g.px(x, y, { em: "#5a4430", air: true }); g.px(x - fl, y - 1, { em: "#c8a878", air: true }); g.px(x + fl, y - 1, { em: "#c8a878", air: true }); g.px(x - 1, y - fl, { em: "#d8c098", air: true }); g.px(x + 1, y - fl, { em: "#d8c098", air: true });
  }
  if (P.rays > 0) for (const [u, v] of [[34, 2], [20, 21]]) {
    // Eyes Open: rays out of the staring eyespots
    const c = Wn(u, v);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + P.seed * 0.15; for (let j = 4; j < 10 + P.rays * 40; j++) g.px(c[0] + Math.cos(a) * j, c[1] + Math.sin(a) * j, { em: (j % 4 ? "#ffd25c" : "#fff6d0") + hex2(230 * P.rays * (1 - j / 52)), air: true }); }
  }
  const out = g.render(rage ? "#ff9a3a" : "#ffe08a", rage ? 0.55 : 0.4);
  out.outline("#120c08");
  return out;
}

function fx(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX + 2; g.oy = FGY - 4;
  const WING = g.mat(["#1e160e", "#342618", "#4e3a24", "#6a5034", "#8a6c48", "#ac8e66", "#d0b48e"]);
  const DARKW = g.mat(["#140e0a", "#22180e", "#342416", "#483420", "#5e462c", "#78603e", "#98805a"]);
  const PALEW = g.mat(["#4a3e2c", "#64563e", "#807054", "#9e8e6e", "#bcac8a", "#d8caa8", "#f2e8cc"]);
  const FUR = g.mat(["#3a2c1c", "#54402a", "#705838", "#8e744c", "#ae9266", "#ccb28a", "#e8d4b0"]);
  const ROSE = g.mat(["#2a1010", "#46201a", "#683226", "#8a4a34", "#ac6648", "#cc8a64", "#eab48e"]);
  const RUFF = g.mat(["#6a6254", "#8a8270", "#aaa28e", "#c6c0ac", "#dedac8", "#f0ecde", "#ffffff"]);
  const EYE = g.mat(["#06040a", "#0c0a12", "#16121c", "#201a28", "#2e2638", "#40364e", "#8a7ea0"], 3);
  const C = [0, -84], ct = Math.cos(P.lean), st = Math.sin(P.lean);
  // She is drawn a third bigger than her sketch coordinates, round the middle of her body.
  const S = 1.32, CY = -76;
  const F = (x: number, y: number) => { const dx = (x - C[0]) * S, dy = (y - C[1]) * S; return [C[0] + dx * ct - dy * st, CY + dx * st + dy * ct + P.bob]; };
  const blobT = (x: number, y: number, rx: number, ry: number, m: number, round = 1) => { const a = F(x, y); g.blob(a[0], a[1], rx * S, ry * S, m, P.lean, round); };
  const eye = Math.max(P.eye, rage ? 1 : 0);

  // Both wings of the rendered figure (art/figures/mothmother.py): the same root, size and reach, so dust and rays sit on them.
  const SW = 1.24, wingAt = (sd: number, turn: number) => {
    const a = Math.max(turn, 0.1), r = F(sd * 6, -92), c = Math.cos(a), si = Math.sin(a), up = c > 0.05 ? (r[1] + 164 - 13.2 * SW * si) / (61 * SW * c) : 9;
    const s = Math.max(0.5, Math.min(P.ws, up, si > 0.9 ? 1.12 : 9));
    return (u: number, v: number) => [r[0] + (sd * si * u * s + sd * c * v) * SW, r[1] + (-c * u * s + si * v) * SW];
  };
  const wings = [wingAt(-1, P.wa), wingAt(1, P.wb)];
  const segs: number[][] = [];
  for (let i = 0; i < 6; i++) { const t = i / 5, ang = 2.0 - P.cu * 0.9 * t, r = 8 + i * 6.4; segs.push([-6 + Math.cos(ang) * r * 0.9 - 2, -78 + Math.sin(ang) * r]); }
  // the lamp: brighter as it flares
  for (let i = 1; i < 6; i++) { const [x, y] = segs[i], a = F(x, y - 5 + i * 0.6); for (let j = Math.round((-7 + i) * S); j <= Math.round((7 - i) * S); j++) g.px(a[0] + j, a[1], { em: "#ffe8a0" + hex2(Math.max(0, P.lamp - 0.35) * 300), air: true }); }
  { const a = F(segs[2][0], segs[2][1]); g.lights.push({ x: a[0], y: a[1], z: 16, c: "#ffe08a", p: 0.3 + P.lamp * 0.7, r: 40 + P.lamp * 30 }); }
  if (P.scales > 0) for (let k = 0; k < 14; k++) {
    // wing dust drifting down
    const q = wings[k % 2](10 + rnd(k * 3) * 50, -6 + rnd(k * 7) * 30), fall = ((P.seed * 3 + k * 5) % 16) * P.scales;
    g.px(q[0] + Math.sin(k + P.seed) * 2, q[1] + fall, { em: (k % 3 ? "#d8c098" : "#fff0c8") + hex2(200 * P.scales * (1 - fall / 20)), air: true });
  }
  if (P.ring > 0) for (let k = 0; k < 2; k++) {
    // Dust Rings: rings of glittering dust rolling out along the ground
    const r = 20 + P.ring * 70 - k * 22; if (r < 8) continue;
    for (let j = 0; j < 60; j++) { const a = (j / 60) * Math.PI * 2; g.px(Math.cos(a) * r, -4 + Math.sin(a) * r * 0.3, { em: (j % 3 ? "#d8c098" : "#fff0c8") + hex2(220 * (1 - P.ring * 0.7)), air: true }); }
  }
  if (P.lance > 0) for (let k = 0; k < 3; k++) {
    // Lamp Lances: shafts of lamp light out of the belly
    const s = F(segs[2][0], segs[2][1]), a = 0.25 + (k - 1) * 0.35, len = 150;
    for (let j = 8; j < len; j++) for (let w = -1; w <= 1; w++) g.px(s[0] + Math.cos(a) * j - Math.sin(a) * w, s[1] + Math.sin(a) * j + Math.cos(a) * w, { em: (w === 0 ? "#fffbe8" : "#ffd25c") + hex2(255 * P.lance * (1 - j / len * 0.6)), air: true });
  }
  if (P.gust > 0) for (let k = 0; k < 8; k++) {
    // Wing Gust: arcs of beaten air with scales in them
    const r0 = 34 + (1 - P.gust) * 60 + k * 7, y0 = -120 + k * 10;
    for (let j = 0; j < 22; j++) { const a = -0.55 + (j / 21) * 1.1; g.px(24 + Math.cos(a) * r0, y0 + Math.sin(a) * r0 * 0.5 + 18, { em: (k % 2 ? "#fff0c8" : "#d8c098") + hex2(170 * P.gust * (1 - Math.abs(j - 10.5) / 11)), air: true }); }
  }
  if (P.moon > 0) {
    // Moonfall: a pale moon swelling over her
    const cx = 10, cy = -150 - P.bob * 0.3, r = 6 + P.moon * 9;
    g.disc(cx, cy, r + 3, { em: "#fff0c840", air: true }); g.disc(cx, cy, r, { em: "#fff6dc", air: true }); g.disc(cx + 3, cy - 2, r * 0.3, { em: "#e8dcc0", air: true }); g.disc(cx - 4, cy + 3, r * 0.2, { em: "#e8dcc0", air: true });
    g.lights.push({ x: cx, y: cy, z: 30, c: "#fff0c8", p: 0.6 * P.moon, r: 90 });
  }
  if (P.fall > 0) for (let k = 0; k < 6; k++) {
    const x = -60 + k * 24 + rnd(k) * 10, y = -150 + ((P.seed * 18 + k * 23) % 150);
    g.disc(x, y, 3, { em: "#fff6dc", air: true }); for (let j = 1; j < 10; j++) g.px(x, y - j * 1.5, { em: "#fff0c8" + hex2(200 - j * 20), air: true });
  }
  if (P.swarm > 0) for (let k = 0; k < 12; k++) {
    // Swarm: little moths spiralling off her
    const a = P.seed * 0.9 + k * 0.52, r = 20 + k * 6 * P.swarm + P.swarm * 20, x = Math.cos(a) * r + 4, y = -84 + Math.sin(a) * r * 0.6 + P.bob;
    const fl = (P.seed + k) % 2 ? 2 : 1;
    g.px(x, y, { em: "#5a4430", air: true }); g.px(x - fl, y - 1, { em: "#c8a878", air: true }); g.px(x + fl, y - 1, { em: "#c8a878", air: true }); g.px(x - 1, y - fl, { em: "#d8c098", air: true }); g.px(x + 1, y - fl, { em: "#d8c098", air: true });
  }
  if (P.rays > 0) for (const W of wings) for (const [u, v] of [[36, 2], [20, 20]]) {
    // Eyes Open: rays out of the staring eyespots
    const c = W(u, v);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + P.seed * 0.15; for (let j = 4; j < 10 + P.rays * 40; j++) g.px(c[0] + Math.cos(a) * j, c[1] + Math.sin(a) * j, { em: (j % 4 ? "#ffd25c" : "#fff6d0") + hex2(230 * P.rays * (1 - j / 52)), air: true }); }
  }
  void eye; void blobT; void ct; void st;
  return g.render("#ffd25c", 0.2);
}

export const MOTHMOTHER: Figure = { base: BASE, anims: ANIMS, paint, fx, scheme: "moves", rage: { eye: 1 } };
