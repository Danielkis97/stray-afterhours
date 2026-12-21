// Duchess Coo, Queen of the Rooftops, as a posed figure (see gfx/bossrig): a great grey pigeon on the wing, an
// iridescent throat, a pink feather boa with a string of pearls under it, a tiara with one cyan stone. Phase two:
// the feathers on end, the tiara slipped over one eye, the eye burning. Drawing only.
import type { Pix } from "./pixel";
import { Rig } from "./rig";
import { FW, FH, FCX, FGY, blender, ease, rnd, hex2, type Figure, type Pose } from "./figure";

const BASE: Pose = {
  bob: 0, tilt: 0, hp: 0, jaw: 0, // body height, pitch (nose down is positive), head pitch, beak
  wa: 1.25, wb: 1.0, ws: 1, // wings: near and far angle (0 straight up, PI/2 straight back, PI down), spread
  ta: 0, ft: 0, // tail fan lift, feet (1 tucked, -1 talons thrust forward)
  sx: 1, // sideways squash while she spins (a switch: -1 is the far side)
  fb: 0, gust: 0, whirl: 0, drop: 0, rush: 0, dust: 0, // feathers thrown, the gust, the twister, droppings, dive streaks, landing
  slip: 0, ruff: 0, blaze: 0, seed: 0, // tiara slipped, feathers on end, the eye
};
const mix = blender(BASE, ["sx"]);

const flap = (p: number, lo = 0.3, hi = 2.2) => (lo + hi) / 2 - ((hi - lo) / 2) * Math.cos(p);
const RAISE: Pose = { wa: 0.1, wb: -0.1, ws: 1.1, tilt: -0.22, bob: -3, hp: -0.15, ta: 0.3 };
const THROW: Pose = { wa: -1.15, wb: -1.35, ws: 1.1, tilt: 0.24, bob: 2, hp: 0.2, jaw: 1 };
const CLIMB: Pose = { bob: -10, wa: 0.15, wb: 0, ws: 1, hp: 0.55, ta: 0.4, ft: 1 };
const STOOP: Pose = { tilt: 0.85, wa: 1.75, wb: 1.6, ws: 0.72, hp: -0.35, ft: -1, jaw: 0.6, rush: 1, bob: 2 };
const HOVER: Pose = { bob: -7, ta: 0.85, hp: -0.45, ft: 1, tilt: -0.08 };
const WRAP: Pose = { wa: 1.75, wb: 1.65, ws: 0.42, tilt: 0.05, bob: 1, hp: 0.3, ft: 1 };
const REAR: Pose = { tilt: -0.36, wa: 0.75, wb: 0.6, ws: 1.15, bob: -4, hp: -0.25, jaw: 0.3, ta: 0.5 };

const ANIMS: Figure["anims"] = {
  idle: { n: 8, fps: 9, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2; return { wa: flap(p), wb: flap(p - 0.5) - 0.2, bob: Math.round(-1.6 * Math.cos(p)), ta: 0.08 * Math.sin(p), jaw: i === 6 ? 0.4 : 0 }; } },
  walk: { n: 8, fps: 13, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2; return { wa: flap(p, 0.2, 2.3), wb: flap(p - 0.5, 0.2, 2.3) - 0.2, bob: Math.round(-2 * Math.cos(p)), tilt: 0.14, hp: -0.08, ft: 1 }; } },
  // 0 Feather Storm: both wings go up and back, the chest out; then she throws them forward and the feathers fly.
  wind0: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, RAISE, ease(i / 4)) : { ...RAISE, ws: 1.1 + (i % 2) * 0.05, seed: i }) },
  rel0: { n: 7, fps: 14, at: (i) => ([
    { ...THROW, fb: 1 }, { ...THROW, fb: 0.8, seed: 1 }, { ...THROW, wa: -0.9, fb: 0.55, seed: 2 }, { ...mix(THROW, {}, 0.35), fb: 0.3, seed: 3 },
    mix(THROW, {}, 0.6), mix(THROW, {}, 0.85), {} ] as Pose[])[i] },
  // 1 Dive: she climbs, looks down the beak at you, folds the wings and comes down talons first.
  wind1: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, CLIMB, ease(i / 3)) : { ...CLIMB, bob: -10 - (i % 2), wa: 0.15 + (i % 2) * 0.5, seed: i }) },
  go1: { n: 2, fps: 14, loop: true, at: (i) => ({ ...STOOP, ws: 0.72 - i * 0.06, seed: i + 2 }) },
  rel1: { n: 6, fps: 12, at: (i) => ([
    { bob: 7, wa: 0.5, wb: 0.3, ws: 1.1, dust: 1, jaw: 0.5, ft: -0.4 }, { bob: 6, wa: 0.9, wb: 0.7, dust: 0.7, seed: 1 }, { bob: 4, wa: 1.6, wb: 1.4, dust: 0.4, seed: 2 },
    { bob: 1, wa: 2.1, wb: 1.9, dust: 0.15, seed: 3 }, { bob: -1, wa: 1.2 }, {} ] as Pose[])[i] },
  // 2 Droppings: she flutters up over your head, tail lifted, looking the other way.
  wind2: { n: 6, fps: 14, hold: 2, at: (i) => ({ ...mix({}, HOVER, ease(Math.min(1, i / 3))), wa: i % 2 ? 0.4 : 1.9, wb: i % 2 ? 0.3 : 1.7, seed: i }) },
  rel2: { n: 8, fps: 14, at: (i) => ({ ...mix(HOVER, {}, i < 5 ? 0 : ease((i - 4) / 3)), wa: i % 2 ? 0.4 : 1.9, wb: i % 2 ? 0.3 : 1.7, drop: i < 6 ? 1 - i / 6 : 0, seed: i }) },
  // 3 Tornado (phase two): the wings wrap round her and she turns into a spinning top.
  wind3: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, WRAP, ease(i / 4)), whirl: 0.5 * ease(i / 4) } : { ...WRAP, whirl: 0.6 + (i % 2) * 0.15, sx: i % 2 ? 0.6 : 1, seed: i }) },
  rel3: { n: 12, fps: 16, at: (i) => ({ ...WRAP, ws: 0.85, wa: 1.5, wb: 1.4, sx: [1, 0.45, -1, -0.45][i % 4], whirl: i < 9 ? 1 : 1 - (i - 8) / 4, bob: i % 2, seed: i }) },
  // 4 Royal Gust (phase two): she rears right back and beats the whole street flat with one clap of the wings.
  wind4: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, REAR, ease(i / 4)) : { ...REAR, tilt: -0.36 - (i % 2) * 0.03, seed: i }) },
  rel4: { n: 7, fps: 13, at: (i) => ([
    { ...THROW, wa: -1.3, wb: -1.5, ws: 1.2, gust: 1 }, { ...THROW, wa: -1.3, wb: -1.5, ws: 1.2, gust: 0.8, seed: 1 }, { ...THROW, gust: 0.55, seed: 2 }, { ...mix(THROW, {}, 0.4), gust: 0.3, seed: 3 },
    mix(THROW, {}, 0.65), mix(THROW, {}, 0.88), {} ] as Pose[])[i] },
  // The phase change: she shakes herself out, every feather stands up, the tiara slips; the shriek.
  shift: { n: 10, fps: 8, hold: 8, at: (i) => ([
    { bob: 2, tilt: 0.1, hp: 0.3, ws: 0.6, wa: 1.7, wb: 1.5 }, { bob: 3, tilt: -0.1, hp: 0.3, ws: 0.6, wa: 1.7, wb: 1.5, ruff: 0.3 }, { bob: 2, tilt: 0.12, ws: 0.7, wa: 1.5, wb: 1.3, ruff: 0.5, slip: 0.3 },
    { bob: 1, tilt: -0.12, ws: 0.8, wa: 1.2, wb: 1, ruff: 0.7, slip: 0.6, blaze: 0.4 }, { ...mix({}, REAR, 0.7), ruff: 0.9, slip: 0.9, blaze: 0.8 },
    { ...REAR, jaw: 1, ruff: 1, slip: 1, blaze: 1 }, { ...REAR, jaw: 1, ruff: 1, slip: 1, blaze: 1, hp: -0.35 }, { ...REAR, jaw: 1, ruff: 1, slip: 1, blaze: 1, seed: 1 },
    { ...REAR, jaw: 1, ruff: 1, slip: 1, blaze: 1, hp: -0.32, seed: 2 }, { ...REAR, jaw: 1, ruff: 1, slip: 1, blaze: 1, seed: 3 } ] as Pose[])[i] },
};

function paint(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX + 6; g.oy = FGY - 8;
  const GREY = g.mat(["#1c1c2a", "#2c2c40", "#42425a", "#5c5c78", "#7c7c98", "#a2a2bc", "#d0d0e2"]);
  const SLATE = g.mat(["#12121c", "#1e1e2e", "#2e2e44", "#42425c", "#5a5a76", "#787892", "#a0a0b6"]);
  const PALE = g.mat(["#4a4a60", "#66667e", "#84849c", "#a4a4ba", "#c2c2d4", "#dcdce8", "#f6f6fc"]);
  const IRI = g.mat(["#0e2630", "#124048", "#18645e", "#2a8a72", "#58b08a", "#9a8ad8", "#e0c8ff"], 2);
  const PINK = g.mat(["#4a1030", "#7a1c4c", "#aa2c68", "#d8488a", "#f470a8", "#ff9cc4", "#ffd0e4"]);
  const ROSE = g.mat(["#5a1c3c", "#8a2c58", "#bc4478", "#e4689a", "#fa90b8", "#ffb8d2", "#ffe0ec"]);
  const GOLD = g.mat(["#3a1e10", "#6a3a14", "#9a5e18", "#c88a22", "#e8b83a", "#f8dc6c", "#fff6b8"], 2.5);
  const BEAK = g.mat(["#3c1c0c", "#6a3410", "#9a5218", "#c87a24", "#e8a23c", "#f8c868", "#ffe8a8"], 1.5);
  const FOOT = g.mat(["#4a1018", "#7a1c26", "#a82c38", "#d04a52", "#e87078", "#f89ca0", "#ffc8c8"]);
  const PEARL = g.mat(["#6a6470", "#8e8894", "#b0aab6", "#cec8d2", "#e4e0e8", "#f4f2f6", "#ffffff"], 3);
  const C = [0, -70], sx = P.sx, ct = Math.cos(P.tilt), st = Math.sin(P.tilt);
  const rot = (x: number, y: number, cx: number, cy: number, a: number) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; };
  // Whole-body transform: she pitches round her middle, bobs on the wing and turns side on while she spins.
  const F = (x: number, y: number) => { const dx = x - C[0], dy = y - C[1]; return [(C[0] + dx * ct - dy * st) * sx, C[1] + dx * st + dy * ct + P.bob]; };
  const Hd = (x: number, y: number) => { const p = rot(x, y, 20, -100, P.hp); return F(p[0], p[1]); };
  const limbT = (T: (x: number, y: number) => number[], x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, m: number, round = 1) => { const a = T(x0, y0), b = T(x1, y1); g.limb(a[0], a[1], b[0], b[1], r0, r1, m, round); };
  const blobT = (T: (x: number, y: number) => number[], x: number, y: number, rx: number, ry: number, m: number, round = 1) => { const a = T(x, y); g.blob(a[0], a[1], Math.max(1.5, rx * Math.abs(sx)), ry, m, P.tilt * Math.sign(sx), round); };
  const slabT = (T: (x: number, y: number) => number[], pts: number[][], m: number, bevel = 1.2) => g.slab(pts.map(([x, y]) => T(x, y)), m, bevel);
  const ruff = Math.max(P.ruff, rage ? 1 : 0), blaze = Math.max(P.blaze, rage ? 0.7 : 0), slip = Math.max(P.slip, rage ? 1 : 0);

  // A wing: an arm from the shoulder and a fan of flight feathers off it, the leading one longest. The fan closes
  // toward straight back, so mid-beat the wing is seen edge on.
  const wing = (sxw: number, syw: number, a: number, far: boolean) => {
    const s = P.ws, n = far ? 6 : 7, back = Math.PI / 2 + 0.25;
    const dir = (t: number) => [-Math.sin(t), -Math.cos(t)];
    const d0 = dir(a), arm = 12 + 14 * Math.min(1, s), ex = sxw + d0[0] * arm, ey = syw + d0[1] * arm;
    g.bias = far ? -0.14 : 0;
    for (let k = n - 1; k >= 0; k--) {
      const gap = back - a, spread = Math.abs(gap) < 0.62 ? (gap >= 0 ? 0.62 : -0.62) : gap * 0.85, t = k / (n - 1), fa = a + spread * t + (ruff > 0 ? (rnd(k * 7 + (far ? 3 : 0)) - 0.5) * 0.12 * ruff : 0), d = dir(fa);
      const bx = ex + (sxw - ex) * t * 0.9, by = ey + (syw - ey) * t * 0.9, len = (far ? 48 : 54) * (1 - t * 0.5) * s, w = 4.8 - t * 1.2;
      const nx = -d[1], ny = d[0], tx = bx + d[0] * len, ty = by + d[1] * len, mx = bx + d[0] * len * 0.82, my = by + d[1] * len * 0.82;
      g.begin((far ? 1 : 8) + (n - k) * 0.08);
      slabT(F, [[bx + nx * w, by + ny * w], [mx + nx * w * 0.85, my + ny * w * 0.85], [tx, ty], [mx - nx * w * 0.85, my - ny * w * 0.85], [bx - nx * w, by - ny * w]], k % 2 ? GREY : SLATE, 1.4);
      // the two dark bars every pigeon wears, and a dark tip
      for (const q of [0.5, 0.68, 0.93]) { const qx = bx + d[0] * len * q, qy = by + d[1] * len * q; for (let j = -w; j <= w; j++) { const o = F(qx + nx * j, qy + ny * j); g.px(o[0], o[1], { tone: q > 0.9 ? -0.34 : -0.26, own: true }); g.px(o[0] + d[0], o[1] + d[1], { tone: q > 0.9 ? -0.34 : -0.2, own: true }); } }
    }
    g.begin(far ? 1.8 : 8.8);
    for (let k = 0; k < 5; k++) { const t = k / 4; blobT(F, sxw + (ex - sxw) * t, syw + (ey - syw) * t, 6.4 - t * 1.6, 5 - t * 1.2, far ? SLATE : GREY, 0.6); }
    blobT(F, sxw, syw, 6.4, 5.6, far ? SLATE : GREY);
    g.bias = 0;
  };

  // ---- back to front: the far wing, the tail fan, the body.
  wing(2, -86, P.wb, true);
  g.begin(2);
  for (let k = 0; k < 6; k++) {
    const a = Math.PI * 0.86 + (k - 2.5) * 0.11 + P.ta * 0.75, d = [Math.cos(a), Math.sin(a) * -1], len = 30 - Math.abs(k - 2.5) * 2;
    const bx = -22, by = -66 + (k - 2.5) * 1.4, nx = -d[1], ny = d[0];
    slabT(F, [[bx + nx * 3, by + ny * 3], [bx + d[0] * len + nx * 3.4, by + d[1] * len + ny * 3.4], [bx + d[0] * (len + 4), by + d[1] * (len + 4)], [bx + d[0] * len - nx * 3.4, by + d[1] * len - ny * 3.4], [bx - nx * 3, by - ny * 3]], k % 2 ? SLATE : GREY, 1.2);
    const tp = F(bx + d[0] * (len - 3), by + d[1] * (len - 3)); for (let j = -3; j <= 3; j++) g.px(tp[0] + nx * j, tp[1] + ny * j, { tone: -0.3, own: true });
  }
  // Feet: tucked up under her in flight, thrust forward in the dive.
  const leg = (x: number, z: number, m: number) => {
    const f = P.ft, hipx = x, hipy = -52, kx = x + (f < 0 ? -f * 8 : 2), ky = -44 + (f > 0 ? -f * 3 : 0), fx = x + (f < 0 ? -f * 18 : 5 - f * 3), fy = -40 + (f > 0 ? -f * 5 : f * 4);
    g.begin(z);
    limbT(F, hipx, hipy, kx, ky, 3.4, 2.4, m); limbT(F, kx, ky, fx, fy, 2.2, 1.8, m);
    for (const [tx, ty] of [[5, -1], [5, 2], [3, 4]]) { const a = F(fx, fy), b = F(fx + tx * (f < 0 ? 1.4 : 1), fy + ty); g.line(a[0], a[1], b[0], b[1], { mat: m, make: true }); g.px(b[0], b[1], { mat: PEARL, make: true }); }
  };
  g.bias = -0.12; leg(10, 3, FOOT); g.bias = 0;
  g.begin(5);
  blobT(F, 0, -70, 27, 21, GREY);
  blobT(F, -14, -68, 17, 14, GREY);
  g.begin(5.3);
  blobT(F, 8, -61, 17, 11, PALE, 0.8); // the pale belly
  // Feathers on end (phase two): spikes off the back, the breast and the nape.
  if (ruff > 0.05) for (let k = 0; k < 16; k++) {
    const a = -Math.PI * 0.95 + (k / 15) * Math.PI * 1.35, r0 = 1, r1 = 1 + (4 + rnd(k * 5) * 5) * ruff, cx = Math.cos(a), cy = Math.sin(a);
    g.begin(5.1);
    slabT(F, [[cx * 26 * r0 - cy * 2.4, -70 + cy * 20 * r0 + cx * 2.4], [cx * (26 + r1 * 1.6), -70 + cy * (20 + r1 * 1.6)], [cx * 26 * r0 + cy * 2.4, -70 + cy * 20 * r0 - cx * 2.4]], k % 2 ? GREY : SLATE, 1);
  }
  leg(0, 6, FOOT);
  // Neck and the iridescent throat.
  g.begin(6);
  { const a = F(13, -80), b = Hd(21, -102); g.limb(a[0], a[1], b[0], b[1], 12.5 * Math.max(0.5, Math.abs(sx)), 8.5 * Math.max(0.5, Math.abs(sx)), IRI); }
  for (let k = 0; k < 26; k++) { const a = F(8 + rnd(k * 3) * 16, -98 + rnd(k * 7) * 20); g.px(a[0], a[1], { tone: rnd(k * 11) > 0.5 ? 0.16 : -0.12, own: true }); }
  // Head.
  g.begin(7);
  blobT(Hd, 25, -110, 10.5, 10, GREY);
  blobT(Hd, 20, -104, 7, 6, GREY);
  // Beak: the upper mandible with its white cere, the lower dropping open.
  g.begin(7.6);
  slabT(Hd, [[33, -108], [44 - P.jaw, -105 + P.jaw * 3.4], [33, -104 + P.jaw * 2]], BEAK, 0.8);
  if (P.jaw > 0.3) slabT(Hd, [[33, -110], [41, -108], [33, -105 + P.jaw]], g.mat(["#2a0812", "#4a0e1c", "#70182a", "#98283c", "#bc4456", "#dc7080", "#f4a8b0"]), 0.6);
  g.begin(7.8);
  slabT(Hd, [[32, -114], [46, -110], [34, -108]], BEAK, 1);
  blobT(Hd, 34.5, -113.5, 3.2, 2.4, PEARL);
  // Eye: orange, ringed; it burns in phase two.
  g.begin(8.2);
  { const e = Hd(27, -112);
    // a pigeon's eye set pixel by pixel (owner 17.11.: faces built from shapes never read): the pale bare ring, an
    // orange iris, a round pupil and one glint
    g.stamp(Math.round(e[0]) - 4, Math.round(e[1]) - 4, ["..rrrrr..", ".rooooor.", "roWOOOOor", "roOOkkOor", "roOOkkOor", "roOOOOdor", ".rooooor.", "..rrrrr.."], {
      r: { em: "#cfc8d8" }, o: { em: "#16101c" }, W: { em: "#ffffff" }, O: { em: blaze > 0 ? "#ff5a9a" : "#ff8a1a" }, d: { em: blaze > 0 ? "#c02a6a" : "#c85a10" }, k: { em: blaze > 0 ? "#fff0a0" : "#16101c" } });
    // the lid: half closed and haughty until she loses her temper
    for (let k = 0; k < 8; k++) g.px(e[0] - 4 + k, e[1] - 4 + (blaze > 0 ? (k > 3 ? 1 : 0) : (k < 3 ? 1 : 0)), { em: "#16101c" });
    if (blaze > 0) { for (let k = 0; k < 6; k++) g.px(e[0] - 3 - k * 1.6 + rnd(P.seed + k) * 2, e[1] - 3 - k * 1.5, { em: (k < 2 ? "#fff0c0" : "#ff5a9a") + hex2(220 - k * 32), air: true }); g.lights.push({ x: e[0], y: e[1], z: 16, c: "#ff5a9a", p: 0.6 * blaze, r: 44 }); }
  }
  // The feather boa round the base of the neck, one end trailing down her back; pearls under it.
  g.begin(8.4);
  for (let k = 0; k < 6; k++) { const a = F(-3 - k * 3.4 + Math.sin(P.seed + k) * 0.8, -88 + k * 5.4); g.blob(a[0], a[1], 4.4 - k * 0.3, 4.2 - k * 0.3, k % 2 ? PINK : ROSE); }
  for (let k = 0; k < 9; k++) { const t = k / 8, a = F(0 + t * 30, -91 + Math.sin(t * Math.PI) * 9); g.blob(a[0], a[1], 5, 4.6, k % 2 ? ROSE : PINK); }
  for (let k = 0; k < 9; k++) { const t = k / 8, a = F(6 + t * 22, -84 + Math.sin(t * Math.PI) * 7 + 5); g.blob(a[0], a[1], 1.7, 1.7, PEARL); }
  // The near wing.
  wing(-6, -84, P.wa, false);
  // No tiara (owner 17.11.: not every boss wears a crown). A society hat: wide pink brim, a band of pearls with one
  // cyan stone, and a long white plume trailing behind; knocked askew in phase two.
  g.begin(9.4);
  { const Tr = (x: number, y: number) => { const p = rot(x, y, 24, -119, slip * 0.55); return Hd(p[0] + slip * 3.5, p[1] + slip * 2.5); };
    limbT(Tr, 20, -127, 9, -137, 2.3, 1.7, PEARL); limbT(Tr, 9, -137, -1, -134, 1.7, 0.6, PEARL);
    g.begin(9.5);
    blobT(Tr, 24.5, -120.5, 14.5, 3, PINK, 0.8);
    g.begin(9.7);
    blobT(Tr, 24, -125.5, 7.6, 5.6, PINK);
    limbT(Tr, 16.8, -122.2, 31.6, -123.2, 1.3, 1.3, PEARL);
    const s0 = Tr(27, -122.8); g.rect(s0[0] - 1, s0[1] - 1, 3, 3, { em: "#5af0ff" }); g.px(s0[0] - 1, s0[1] - 1, { em: "#e0ffff" });
    g.lights.push({ x: s0[0], y: s0[1], z: 14, c: "#5af0ff", p: 0.3, r: 24 });
  }

  // ---- what she throws.
  if (P.fb > 0) for (let k = 0; k < 12; k++) {
    // Feather Storm: flight feathers leaving the wings in a fan.
    const a = (k / 11 - 0.5) * 1.3, d = 34 + (1 - P.fb) * 70 + rnd(k + P.seed * 3) * 14, x = 22 + Math.cos(a) * d, y = -84 + Math.sin(a) * d * 0.8;
    for (let j = 0; j < 9; j++) g.px(x - Math.cos(a) * j, y - Math.sin(a) * j * 0.8, { em: (j < 3 ? "#f4f0ff" : k % 2 ? "#c8b0ff" : "#9a8ad8") + hex2(Math.min(255, 255 * P.fb + 60) * (1 - j / 12)), air: true });
  }
  if (P.gust > 0) for (let k = 0; k < 9; k++) {
    // Royal Gust: arcs of beaten air rolling off the wings.
    const r0 = 30 + (1 - P.gust) * 60 + k * 7, y0 = -112 + k * 9;
    for (let j = 0; j < 22; j++) { const a = -0.55 + (j / 21) * 1.1; g.px(26 + Math.cos(a) * r0, y0 + Math.sin(a) * r0 * 0.5 + 20, { em: (k % 2 ? "#e8dcff" : "#c8b0ff") + hex2(170 * P.gust * (1 - Math.abs(j - 10.5) / 11)), air: true }); }
  }
  if (P.whirl > 0) {
    // Tornado: rings of wind and loose feathers winding up round her.
    for (let k = 0; k < 7; k++) {
      const y0 = -36 - k * 14, rx = (20 + k * 6) * (0.6 + 0.4 * P.whirl), ph = P.seed * 1.3 + k * 0.9;
      for (let j = 0; j < 30; j++) { const a = ph + (j / 30) * Math.PI * 1.5; if (Math.sin(a) < -0.2) continue; g.px(Math.cos(a) * rx, y0 + Math.sin(a) * rx * 0.24 + P.bob, { em: (j % 5 === 0 ? "#f4f0ff" : "#c8b0ff") + hex2(190 * P.whirl * (j / 30)), air: true }); }
    }
    for (let k = 0; k < 8; k++) { const a = P.seed * 0.9 + k * 0.8, r0 = 26 + rnd(k * 3) * 30, x = Math.cos(a) * r0, y = -40 - rnd(k * 9) * 90 + Math.sin(a) * 6; for (let j = 0; j < 5; j++) g.px(x + j, y + j * 0.5, { em: "#e8dcff" + hex2(200 * P.whirl), air: true }); }
  }
  if (P.drop > 0) for (let k = 0; k < 7; k++) {
    // Droppings: white, and falling.
    const x = -30 + k * 9 + rnd(k * 3) * 5, y = -40 + (1 - P.drop) * 34 + rnd(k * 7 + P.seed) * 16;
    g.disc(x, y, 2.2, { em: "#f6f2fa", air: true }); g.px(x, y - 3, { em: "#f6f2fa" + hex2(180), air: true }); g.px(x, y - 5, { em: "#f6f2fa" + hex2(110), air: true });
  }
  if (P.rush > 0) for (let k = 0; k < 10; k++) {
    const x0 = -30 - rnd(k * 3 + P.seed) * 30 - k * 3, y0 = -118 - k * 5 + rnd(k + P.seed * 5) * 6, len = 12 + rnd(k * 7 + P.seed) * 20;
    for (let i = 0; i < len; i++) g.px(x0 - i * 0.8, y0 - i * 0.7, { em: (k % 3 ? "#c8b0ff" : "#f4f0ff") + hex2(130 * (1 - i / len)), air: true });
  }
  if (P.dust > 0) for (let k = 0; k < 18; k++) {
    const side = k % 2 ? 1 : -1, d = 14 + (1 - P.dust) * 30 + rnd(k + P.seed * 3) * 30, hgt = rnd(k * 5 + P.seed) * 14 * P.dust + 1, r0 = 1 + rnd(k * 9) * 2.4 * P.dust;
    g.disc(side * d, 6 - hgt, r0, { em: (k % 3 ? "#b8b0c0" : "#e8e0f0") + hex2(Math.min(128, 120 * P.dust + 40)), air: true });
  }
  const out = g.render(rage ? "#ff5a9a" : "#c8b0ff", rage ? 0.55 : 0.45);
  out.outline("#120e1c");
  return out;
}

// What she throws, over the rendered figure: feathers, the gust, the twister, droppings, dive streaks, dust, and the
// fire in her eye (phase two).
function fx(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX + 6; g.oy = FGY - 8;
  const rot = (x: number, y: number, cx: number, cy: number, a: number) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; };
  const blaze = Math.max(P.blaze, rage ? 0.7 : 0);
  if (blaze > 0 && P.sx === 1) {
    const h = rot(27, -112, 20, -100, P.hp), e = rot(h[0], h[1], 0, -70, P.tilt); e[1] += P.bob;
    for (let k = 0; k < 7; k++) g.rect(e[0] - 4 - k * 1.7 + rnd(P.seed + k) * 2, e[1] - 3 - k * 1.5, k < 3 ? 2 : 1, 1, { em: (k < 2 ? "#fff0c0" : "#ff5a9a") + hex2((230 - k * 28) * Math.min(1, blaze + 0.2)), air: true });
  }
  if (P.fb > 0) for (let k = 0; k < 12; k++) {
    // Feather Storm: flight feathers leaving the wings in a fan.
    const a = (k / 11 - 0.5) * 1.3, d = 34 + (1 - P.fb) * 70 + rnd(k + P.seed * 3) * 14, x = 22 + Math.cos(a) * d, y = -84 + Math.sin(a) * d * 0.8;
    for (let j = 0; j < 10; j++) g.rect(x - Math.cos(a) * j, y - Math.sin(a) * j * 0.8 - (j > 2 && j < 8 ? 1 : 0), 1, j > 2 && j < 8 ? 3 : 1, { em: (j < 3 ? "#f4f0ff" : k % 2 ? "#c8b0ff" : "#9a8ad8") + hex2(Math.min(255, 255 * P.fb + 60) * (1 - j / 12)), air: true });
  }
  if (P.gust > 0) for (let k = 0; k < 9; k++) {
    // Royal Gust: arcs of beaten air rolling off the wings.
    const r0 = 30 + (1 - P.gust) * 60 + k * 7, y0 = -112 + k * 9;
    for (let j = 0; j < 22; j++) { const a = -0.55 + (j / 21) * 1.1; g.rect(26 + Math.cos(a) * r0, y0 + Math.sin(a) * r0 * 0.5 + 20, 2, 1, { em: (k % 2 ? "#e8dcff" : "#c8b0ff") + hex2(210 * P.gust * (1 - Math.abs(j - 10.5) / 11)), air: true }); }
  }
  if (P.whirl > 0) {
    // Tornado: rings of wind and loose feathers winding up round her.
    for (let k = 0; k < 7; k++) {
      const y0 = -36 - k * 14, rx = (20 + k * 6) * (0.6 + 0.4 * P.whirl), ph = P.seed * 1.3 + k * 0.9;
      for (let j = 0; j < 30; j++) { const a = ph + (j / 30) * Math.PI * 1.5; if (Math.sin(a) < -0.2) continue; g.rect(Math.cos(a) * rx, y0 + Math.sin(a) * rx * 0.24 + P.bob, 2, 1, { em: (j % 5 === 0 ? "#f4f0ff" : "#c8b0ff") + hex2(190 * P.whirl * (j / 30)), air: true }); }
    }
    for (let k = 0; k < 8; k++) { const a = P.seed * 0.9 + k * 0.8, r0 = 26 + rnd(k * 3) * 30, x = Math.cos(a) * r0, y = -40 - rnd(k * 9) * 90 + Math.sin(a) * 6; for (let j = 0; j < 5; j++) g.px(x + j, y + j * 0.5, { em: "#e8dcff" + hex2(200 * P.whirl), air: true }); }
  }
  if (P.drop > 0) for (let k = 0; k < 7; k++) {
    // Droppings: white, and falling.
    const x = -30 + k * 9 + rnd(k * 3) * 5, y = -40 + (1 - P.drop) * 34 + rnd(k * 7 + P.seed) * 16;
    g.disc(x, y, 2.2, { em: "#f6f2fa", air: true }); g.disc(x, y, 1, { em: "#b8b4c8", air: true }); g.px(x, y - 3, { em: "#f6f2fa" + hex2(180), air: true }); g.px(x, y - 5, { em: "#f6f2fa" + hex2(110), air: true });
  }
  if (P.rush > 0) for (let k = 0; k < 10; k++) {
    const x0 = -30 - rnd(k * 3 + P.seed) * 30 - k * 3, y0 = -118 - k * 5 + rnd(k + P.seed * 5) * 6, len = 12 + rnd(k * 7 + P.seed) * 20;
    for (let i = 0; i < len; i++) g.px(x0 - i * 0.8, y0 - i * 0.7, { em: (k % 3 ? "#c8b0ff" : "#f4f0ff") + hex2(130 * (1 - i / len)), air: true });
  }
  if (P.dust > 0) for (let k = 0; k < 18; k++) {
    const side = k % 2 ? 1 : -1, d = 14 + (1 - P.dust) * 30 + rnd(k + P.seed * 3) * 30, hgt = rnd(k * 5 + P.seed) * 14 * P.dust + 1, r0 = 1 + rnd(k * 9) * 2.4 * P.dust;
    g.disc(side * d, 6 - hgt, r0, { em: (k % 3 ? "#b8b0c0" : "#e8e0f0") + hex2(Math.min(128, 120 * P.dust + 40)), air: true });
  }
  return g.render("#c8b0ff", 0.2);
}

export const PIGEONQUEEN: Figure = { base: BASE, switches: ["sx"], anims: ANIMS, paint, fx, scheme: "moves" };
