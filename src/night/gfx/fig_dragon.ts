// Wyrm, the elementalist: a dragon lord on two legs. A barrel of a chest with a furnace behind the plates, a thick short
// neck, a heavy skull with an ember between the teeth and two great ivory horns; ember-red wings he carries half open like
// a cloak, a tail as thick as a thigh. Few colours, large areas: dark teal, pale plates, red sails, ivory. The breath is the weapon.
import { type Hero, type Ctx, type HPose, type Pt, tones, band, tri, glow, alpha, clamp, rnd, TAU } from "./hero";
import { DRAGON as DRAGON0 } from "./hero_dragon";
import { art, lock, sway, type Ink } from "./anime";
import { bend } from "./rig";

const FIRE: [string, string, string] = ["#fff6c8", "#ffb04a", "#e8501e"];
// The head from the side: t scales, T and U their light, d and D shadow, k ink, n nostril. The jaw is a piece of its own.
const HEAD = [
  "........dtttd.................",
  ".....ddtTTTTTtdd..............",
  "...ddtTTUUTTTTTtdd............",
  "..dtTTTUUUTTTTTTTTtdd.........",
  ".dtTTTTTTTTTTTTTTTTTttd..dd...",
  ".dtTTTTTttttttTTTTTTTTtddUtd..",
  ".dttTTTTttttttTTTUUUTTTTTTTtd.",
  "..dtttttttttttTTTTTTTTTnnTTtd.",
  "..ddttttttttttttTTTTTTTTTTTtd.",
  "...ddttttttttttttttttttttttttd",
  "....dddtttttttddddddddddddttd.",
  "...........................d..",
], JAW = [
  "cccccccccccccccc..",
  ".eccccccccccccce..",
  "..eeccccceeeeee...",
  "....eeeee.........",
];
/** Gold, slit and level, under a dark ridge. */
const EYE: Record<string, string[]> = {
  open: ["kkkkkk.", ".yYkYkk", ".yYkYy.", "..yky.."], fierce: ["kkkk...", ".kkkkkk", ".yYkYy.", "..yky.."], shut: [".......", ".......", "k....kk", ".kkkkk."], glad: [".......", "..kkk..", ".k...k.", "......."], pinch: [".kk....", "...kkk.", ".kkk...", "......."],
};
const mouth = (c: Ctx): Pt => c.hp(17, 5 + c.p.mo * 1.4), mixP = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** One wing from its root: s 1 to the back, -1 to the front, k its size; folded at wb 0, a sail at 1. */
function wing(c: Ctx, root: Pt, s: number, k: number, mat: number) {
  const { g, p, M, look: L } = c, w = clamp(p.wb), f = Math.sin(p.t * 0.9) * w * 1.6, at = (x0: number, y0: number, x1: number, y1: number, q = 0): Pt => [root[0] - s * (x0 + (x1 - x0) * w) * k, root[1] + (y0 + (y1 - y0) * w + f * q) * k];
  const W = at(9, -13, 11, -18, 0.3), T = [at(19, 2, 33, -24, 1), at(17, 14, 32, -4, 0.8), at(10, 22, 21, 8, 0.5), at(2, 13, 6, 12)];
  for (let i = 0; i < 3; i++) {
    const m = mixP(mixP(T[i], T[i + 1], 0.5), W, 0.2);
    for (const q of [[W, T[i], m], [W, m, T[i + 1]]]) { const z = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); if (Math.abs(z) > 2) g.slab(q, mat, 0.8); }
  }
  g.slab([root, W, T[3]], mat, 0.8);
  for (const [i, r] of w < 0.15 ? [[1, 1], [0, 1.1]] : [[2, 0.9], [1, 0.9], [0, 1.1]]) g.limb(W[0], W[1], T[i][0], T[i][1], r, 0.5, M.scale);
  g.limb(root[0], root[1], W[0], W[1], 1.9, 1.5, M.scale); g.blob(W[0], W[1], 1.7, 1.7, M.scale);
  const cl = at(8, -18, 9, -23, 0.3); g.limb(W[0], W[1], cl[0], cl[1], 1.6, 0.6, M.ivory);
  // awakened, the edge of the sail burns
  if (L && L.rank >= 2) for (let i = 0; i < 3; i++) for (let u = 0; u <= 1; u += 0.05) { const q = mixP(mixP(T[i], T[i + 1], u), W, 0.4 * Math.sin(Math.PI * u) * 0.5 + 0.05); for (const j of [0, 1, 2]) { const e = mixP(q, W, j * 0.06); g.px(e[0], e[1], { own: true, em: alpha(L.cols[j], 0.9 - j * 0.25) }); } }
}

export const DRAGON: Hero = {
  ...DRAGON0,
  build: { leg: 16.4, torso: 13.4, hip: 6, chest: 8.4, arm: 17.6, armR: 3, legR: 3.4, hrx: 8, hry: 7, neck: 11, shW: 7.4, hipW: 3.4, stoop: -0.06, foot: 5.6, head: 1 },
  mats: (g) => {
    const m = DRAGON0.mats(g), scale = g.mat(tones("#1f8f8c", "#08123c", "#a8ffe0", 0.85, 0.6)), sash = g.mat(tones("#26407c", "#08082a", "#8ac0ff", 0.8, 0.45));
    return { ...m, scale, top: scale, arm: scale, hand: scale, hips: scale, leg: scale, shoe: scale, sash, ivory: g.mat(tones("#f2e2b8", "#6a3a3a", "#ffffff", 0.7, 0.5)), wing: g.mat(tones("#d8402c", "#3a0a34", "#ffb050", 0.8, 0.55)), hair: g.mat(tones("#1c6a9a", "#0a0c3a", "#8af0ff", 0.8, 0.55)), belly: g.mat(tones("#f6dc98", "#9a5a34", "#fffbe0", 0.6, 0.5)) };
  },
  stance: { ax: 1.6, ay: 8.4, ab: 1, grip: 1, bx: 7.4, by: 5.4, bb: 1, hx: 7.4, fx: -7, gx: 8, wb: 0.5, px: 0 },
  motion: {
    // proud and slow: the chest fills, the neck follows, the tail sweeps the ground
    idle: (i, p) => { const u = (i / 8) * TAU; return { hx: 7.4 + 0.8 * Math.sin(u - 0.6), hy: -0.7 * Math.sin(u), br: Math.sin(u) * 1.4, wb: 0.5 + 0.06 * Math.sin(u - 0.4), tail: 1.5 * Math.sin(u - 0.8), bx: 7.4 + 0.3 * Math.sin(u - 0.5), by: p.by }; },
    // long strides under half open wings, neck stretched, tail off the ground
    run: (i, p) => { const u = (i / 8) * TAU; return { fx: p.fx * 1.35, gx: p.gx * 1.35, fy: p.fy * 1.3, gy: p.gy * 1.3, lean: 0.24, px: -2, hx: 8.4, hy: 3 + 0.8 * Math.cos(u * 2 - 0.9), wb: 0.7 + 0.2 * Math.sin(u * 2 + 0.6), fly: 0.75 + 0.25 * Math.sin(u * 2 - 0.4), tail: 1.4 * Math.sin(u * 2 - 1), ax: -3 - 2 * Math.cos(u), ay: 5.4, bx: 1.4 + 2 * Math.cos(u), by: 5, bb: 1, grip: 0 }; },
    // he brakes with his wings
    stop: (i, p) => ({ wb: [0.95, 0.8, 0.64, 0.52][i], fly: [0.7, 0.4, 0.1, 0][i], fx: p.fx - 2, gx: p.gx + 2, px: p.px + 1, hx: 7.4 - [3, 2, 1, 0][i], grip: 0, lean: p.lean * 1.4 }),
    dash: (i, p) => ({ lean: 0.62, px: -7, hx: 10, hy: 9, wb: 0.3 + (i % 2) * 0.12, fly: 1.1, tail: i % 2 ? 0.8 : -0.8, ax: -5, ay: 3.4, bx: -4, by: 3.4, grip: 0, fx: p.fx - 5, gx: p.gx - 5 }),
    hurt: (i, p) => ({ hx: 6 + p.hx * 1.6, hy: 1 + p.hy, wb: [0.6, 0.5, 0.3, 0.1][i], fly: [0.6, 0.4, 0.2, 0][i], fx: -4, gx: 8, px: p.px + 2, grip: 0 }),
    die: (i, p) => { const k = [0, 0, 0, 0.3, 0.7, 1, 1, 1, 1][i]; return { py: p.py + 6 * k, fy: p.fy - 8 * k, gy: p.gy - 6 * k, px: p.px + 11 * k, fx: p.fx - 2 + 12 * k, gx: p.gx + 2 + 10 * k, hx: 6 - 5 * k, hy: 3 * k, wb: [0.6, 0.7, 0.6, 0.5, 0.4, 0.22, 0.2, 0.2, 0.2][i], fly: [0.6, 0.8, 1, 1.6, 0, 0, 0, 0, 0][i], ax: -1, ay: 5, bx: 4, by: 5 - 4 * k, grip: 0 }; },
    victory: (i, p) => { const up = [0, 0.1, 0.6, 1, 1, 0.8, 0.5, 0.3][i]; return { wb: 0.5 + 0.5 * up, fly: up, ax: 1.6 - 4 * up, ay: 6.8 - 1.6 * up, ab: 1, bx: 5 - 1.4 * up, by: 3 - 11 * up, hx: 7 - 2 * up, hy: -1.4 * up, px: 0, fx: p.fx - 2, gx: p.gx + 3, grip: 0 }; },
  },
  // Rears back, chest swelling and wings opening, then the neck shoots forward behind the flame.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { lean: -0.1, px: -1, hx: 4, hy: -0.6, br: 2, wb: 0.5, ax: -2, ay: 6, bx: 2.4, by: 5, wk: 0.5, eye: 1, tail: 1 },
      { lean: -0.18, px: -1, hx: 1.4, hy: -0.4, br: 3, wb: 0.9, ax: -3.4, ay: 5, bx: 0, by: 5, wk: 1, eye: 1, py: 1, tail: 2 },
      { lean: 0.2, px: -4, hx: 7, hy: 4, mo: 1, e: 0.3, fl: 1, wb: 1, ax: -4, ay: 4.6, bx: 1, by: 6, fx: -9, gx: 5, eye: 1, wk: 0.6, cloth: -1, tail: -1, py: 1 },
      { lean: 0.23, px: -5, hx: 7.4, hy: 4.4, mo: 1, e: 0.62, fl: 1, wb: 0.9, ax: -4, ay: 4.4, bx: 1, by: 6, fx: -9, gx: 5, eye: 1, wk: 0.4, tail: -1.5, py: 1.4 },
      { lean: 0.23, px: -5, hx: 7.4, hy: 4.4, mo: 1, e: 1, fl: 1, wb: 0.8, ax: -4, ay: 4.4, bx: 1, by: 6, fx: -9, gx: 5, eye: 1, tail: -1, py: 1.4 },
      { lean: 0.16, px: -4, hx: 7, hy: 3, mo: 1, e: 0.7, fl: 0.6, wb: 0.6, ax: -3, ay: 5.4, bx: 2, by: 5.4, fx: -8, gx: 5, eye: 1, py: 0.8 },
      { lean: 0.04, px: -1, hx: 7, hy: 1, mo: 0.5, wb: 0.56, e2: 0.4, eye: 3, ax: -2, ay: 6.4, bx: 4, by: 4, fx: -6, gx: 6 },
      { wb: 0.52, e2: 1, eye: 3, grip: 1 },
    ] as HPose[]).map((q): HPose => ({ grip: 0, ...q }))[i],
  },
  // Stretches both wings to their full span and folds them again.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, q = Math.sin(k * Math.PI); return { wb: 0.5 + 0.5 * q, hy: -1.4 * q, hx: 7.4 - 2.4 * q, br: 2 * q, lean: -0.06 * q, ax: 1.6 - 5 * q, ay: 8.4 - 3 * q, bx: 7.4 - 3.4 * q, by: 5.4 - 1.8 * q, grip: q > 0.3 ? 0 : 1, tail: 2 * Math.sin(k * TAU), eye: q > 0.5 ? 2 : 0, t: i }; },
  },
  ult: (i) => { const up = [0, 0, 0.2, 0.9, 1, 1, 1, 1, 0.8, 0.3][i]; return { wb: 0.1 + 0.9 * up, mo: up > 0.5 ? 1 : 0, wk: up, fly: up, ax: -1 - 3.4 * up, ay: 6.8 - 6 * up, ab: 1, bx: 5 + 0.6 * up, by: 3 - 6 * up, hx: 7 - 3.4 * up, hy: -1.4 * up, px: 0, fx: -5, gx: 6, grip: 0 }; },

  back: (c) => {
    const { g, p, M, B } = c, w = clamp(p.wb), down = Math.min(1, Math.abs(Math.sin(p.rot)) * 1.4);
    // the far wing swings to the front as it opens
    g.bias = -0.18; g.begin(0.4); if (w > 0.15 && !down) wing(c, c.tp(-1 + w * 3, B.torso - 2), 0.8 - Math.min(1, w * 2.2) * 1.7, 0.92, M.wing); g.bias = 0;
    // the tail: down from the hips, along the ground, the tip never still
    const up = p.fly ?? 0, a = p.tail, y = (v: number, k: number) => v - up * k, X = c.P[0];
    const q: Pt[] = [[X - 2, c.P[1] + 1], [X - 9, y(-12, 4)], [X - 15, y(-5.6, 8)], [X - 22, y(-3.4, 11) - 0.5 * a], [X - 29 + 0.6 * a, y(-3, 13) - 1.4 * Math.max(0, a)], [X - 34 + 1.4 * a, y(-7.4, 11) - 2 * a]];
    const lie = clamp((Math.abs(Math.sin(p.rot)) - 0.5) * 3), over = Math.max(0, -33 - q[5][0]), flat = [[-2, 1], [-5, 8], [-6.4, 15], [-6, 21], [-5, 24], [-2, 26]];
    q.forEach((v, i) => { v[0] += (over * i) / 5; v[0] += (X + flat[i][0] - v[0]) * lie; v[1] += (c.P[1] + flat[i][1] - v[1]) * lie; });
    const pts: Pt[] = []; for (let i = 0; i < 5; i++) for (let t = 0; t < 1; t += 0.5) { const [p0, p1, p2, p3] = [q[Math.max(0, i - 1)], q[i], q[i + 1], q[Math.min(5, i + 2)]], f = (k: 0 | 1) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t); pts.push([f(0), f(1)]); } pts.push(q[5]);
    const n = pts.length - 1, r = (i: number) => 6 - 4.9 * (i / n);
    g.begin(1.2);
    const e = pts[n], b = pts[n - 1], l = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1, ux = (e[0] - b[0]) / l, uy = (e[1] - b[1]) / l;
    tri(c, [e[0] - uy * 3.4 - ux, e[1] + ux * 3.4 - uy], [e[0] + uy * 3.4 - ux, e[1] - ux * 3.4 - uy], [e[0] + ux * 6, e[1] + uy * 6], M.ivory, 0.9);
    for (let i = 2; i < n - 1; i += 2) { const s = pts[i], d = pts[i + 1], m = Math.hypot(d[0] - s[0], d[1] - s[1]) || 1, nx = -(d[1] - s[1]) / m * -1, ny = (d[0] - s[0]) / m, h = r(i); tri(c, [s[0] - 2 + nx * h * 0.7, s[1] + ny * h * 0.7], [s[0] + 2 + nx * h * 0.7, s[1] + ny * h * 0.7], [s[0] - 2.4 + nx * (h + 3), s[1] + ny * (h + 3)], M.ivory, 0.7); }
    for (let i = 0; i < n; i++) g.limb(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], r(i), r(i + 1), M.scale, 0.8);
    g.begin(1.6); wing(c, c.tp(-4 + down * 3, B.torso - 2.4), 1 - down * 1.7, 1, M.wing);
  },

  leg: (c, side) => {
    // on his toes: thigh forward, hock back, three claws
    const { g, M } = c, hip = side ? c.LB : c.LA, a = side ? c.FB : c.FA, q = (side ? c.p.ga : c.p.fa) * 0.8, co = Math.cos(q), si = Math.sin(q);
    const hock: Pt = [a[0] - 4 * co + 6.6 * si, a[1] - 6.6 * co - 4 * si], k = bend(hip[0], hip[1], hock[0], hock[1], 8.6, 8, -1), toe: Pt = [a[0] + 4.4 * co, a[1] + 0.4 + 4.4 * si];
    g.limb(k[0], k[1], k[2], k[3], 4, 2.7, M.scale); g.limb(hip[0], hip[1], k[0], k[1], 6, 4.4, M.scale); g.limb(k[2], k[3], a[0], a[1], 2.7, 2.6, M.scale); g.limb(a[0], a[1], toe[0], toe[1], 2.6, 2.3, M.scale);
    for (const d of [-1, 0.4, 1.6]) g.px(toe[0] + 1.6 * co + (d === 0.4 ? 1 : 0), toe[1] + d * 0.8 + 1.4 * si, { mat: M.horn, make: true });
    return true;
  },

  torso: (c) => {
    const { g, p, M, B, P } = c, w = sway(c, 0.7);
    // the chest carried in front of him
    const ch = c.tp(2.4, 8.4); g.blob(ch[0], ch[1], 9, 8, M.scale, 0, 0.95);
    // pale plates from throat to belt
    g.begin(3.35); const b0 = c.tp(3.6, 11.4), b1 = c.tp(5.4, 7.6), b2 = c.tp(3, 2.6); g.limb(b0[0], b0[1], b1[0], b1[1], 4, 5.4, M.belly, 0.8); g.limb(b1[0], b1[1], b2[0], b2[1], 5.4, 4, M.belly, 0.8);
    for (let b = 3.4; b < 12; b += 3.4) for (let a = -1.6; a < 11.6; a += 0.5) { const q = c.tp(a, b - (a - 4) * 0.12); g.px(q[0], q[1], { em: "#a8685078", own: true }); }
    // sash and loincloth, gold along the hem; it flies with him
    g.begin(3.5); const s0: Pt = [P[0] + 1.4, P[1]], s1: Pt = [P[0] + 3 - w * 0.6, P[1] + 10]; g.slab([[s0[0] - 4.2, s0[1]], [s0[0] + 4.2, s0[1]], [s1[0] + 4, s1[1]], [s1[0], s1[1] + 3], [s1[0] - 4, s1[1]]], M.sash, 1);
    g.line(s1[0] - 3.4, s1[1], s1[0], s1[1] + 2.6, { mat: M.gold, own: true }, 2); g.line(s1[0], s1[1] + 2.6, s1[0] + 3.4, s1[1], { mat: M.gold, own: true }, 2);
    g.begin(3.6); band(c, 1.6, M.gold, 2, 0.2); const gm = c.tp(5, 1.6); g.blob(gm[0], gm[1], 2.4, 2.4, M.gold); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.px(gm[0] + x, gm[1] + y, { em: "#ff7a2a" });
    // the furnace behind the plates
    const f = c.tp(5, 8); if (p.wk > 0) { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 6) g.px(f[0] + i, f[1] + j, { em: alpha(i * i + j * j < 2 ? "#fff0b0" : "#ff8a2a", 0.3 + 0.6 * p.wk), own: true }); glow(c, f[0], f[1], 4, "#ff8a2a", 0.6 * p.wk, 7); }
  },

  sleeve: (c, side) => {
    const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA, s = c.SA;
    g.limb(e[0] + (h[0] - e[0]) * 0.4, e[1] + (h[1] - e[1]) * 0.4, e[0] + (h[0] - e[0]) * 0.75, e[1] + (h[1] - e[1]) * 0.75, 3.5, 3.5, M.gold);
    if (!side) { g.begin(5.7); g.blob(s[0] - 0.4, s[1] + 1, 5, 4.6, M.scale); tri(c, [s[0] - 4.6, s[1] + 0.4], [s[0] - 0.4, s[1] - 2.6], [s[0] - 6.6, s[1] - 6], M.ivory, 0.9); }
  },
  farHand: (c) => { talon(c, 1); return true; },
  nearHand: (c) => { talon(c, 0); return true; },

  head: (c) => {
    const { g, p, M, H } = c, w = sway(c, 0.7), rk = c.look && c.look.rank >= 1 ? c.look : null;
    // the neck: back, then forward again, pale plates in front
    const n0 = c.tp(2.4, 9.6), n3: Pt = c.hp(-3, 3), n1: Pt = [n0[0] - 3.4, n0[1] + (n3[1] - n0[1]) * 0.42], n2: Pt = [n3[0] - 2.6, n3[1] + (n0[1] - n3[1]) * 0.24], at = (t: number): Pt => { const u = 1 - t, q = (k: 0 | 1) => u * u * u * n0[k] + 3 * u * u * t * n1[k] + 3 * u * t * t * n2[k] + t * t * t * n3[k]; return [q(0), q(1)]; };
    const run = (r0: number, r1: number, mat: number, dx: number) => { for (let i = 0; i < 6; i++) { const a = at(i / 6), b = at((i + 1) / 6); g.limb(a[0] + dx, a[1], b[0] + dx, b[1], r0 + (r1 - r0) * (i / 6), r0 + (r1 - r0) * ((i + 1) / 6), mat); } };
    g.begin(4.4); run(6.4, 5, M.scale, -0.4); g.begin(4.6); run(3.4, 3, M.belly, 2.6);
    for (let t = 0.12; t < 0.95; t += 0.21) { const q = at(t); for (let k = 0; k <= 4; k++) g.px(q[0] + 0.4 + k, q[1] + 0.6 - k * 0.2, { em: "#a8685078", own: true }); }
    // antlers: one clean beam with a tine each, the far one steeper and in shadow
    g.bias = -0.16; lock(c, [[4, -4], [1, -11], [-5, -15], [-11, -15]], 2.6, M.ivory, 0.6, 4.8); g.bias = 0;
    const k = { t: [M.scale, 3], T: [M.scale, 4], U: [M.scale, 5], d: [M.scale, 2], D: [M.scale, 1], n: "#0c2a4a", c: [M.belly, 4], e: [M.belly, 2] } as Record<string, Ink>;
    // jaw, embers, then the skull over it
    const o = Math.round(p.mo * 3); g.begin(5.1); art(c, H[0], H[1], JAW, k, 2, -5 - o, p.tilt);
    const fire = rk ? rk.cols : FIRE; g.begin(5.2);
    for (let j = 0; j <= o; j++) for (let x = 3; x < 15 - j; x++) { const q = c.hp(x, 5 + j); g.px(q[0], q[1], { em: j === o && x % 3 === 0 ? "#ffffff" : x > 5 + ((p.t + j) % 3) && x < 12 ? fire[x % 4 === 1 ? 0 : 1] : "#6a1424" }); }
    g.begin(5.4); art(c, H[0], H[1], HEAD, k, 9, 6, p.tilt);
    for (const x of [6, 9, 12, 15]) { const q = c.hp(x, 5); g.px(q[0], q[1], { em: "#ffffff" }); }
    const mood = p.eye === 2 ? "pinch" : p.blink > 0.5 ? "shut" : p.eye === 3 ? "glad" : p.eye === 1 ? "fierce" : "open";
    art(c, H[0], H[1], EYE[mood], { k: "#0c1a3a", y: rk ? rk.cols[1] : "#ffb020", Y: rk ? rk.cols[0] : "#ffe890" }, 2, 2, p.tilt);
    if (rk || p.eye === 1) { const q = c.hp(1, 1); glow(c, q[0], q[1], 3, rk ? rk.cols[1] : "#ffb020", 0.35, 7); }
    // cheek fins, fanned out behind the jaw; the build burns in their tips
    g.begin(5.6); for (const [x, y, x0, y0, x1, y1] of [[-13, -3.4, -2, -3.4, -3, 2.4], [-8.6, 12.6, -1, 4, 0, 8], [-14.4, 5.6, -2, 0, -2, 6]]) {
      const e = c.hp(x - w * 0.5, y + p.ear * 1.6), a = c.hp(x0, y0), b = c.hp(x1, y1); g.begin(5.6 + (y0 + 4) * 0.05); tri(c, a, b, e, M.wing, 0.8);
      const L = c.look; if (L && L.rank >= 2) for (let t = 0; t < 0.6; t += 0.1) for (const d of [-1, 0, 1]) g.px(e[0] + (a[0] - e[0]) * t, e[1] + (a[1] - e[1]) * t + d, { own: true, em: alpha(L.cols[t < 0.2 ? 0 : t < 0.4 ? 1 : 2], 0.9 - t) });
    }
    g.begin(5.8); const j = c.hp(-2.6, 2.6); g.blob(j[0], j[1], 2.6, 3.6, M.scale);
    lock(c, [[-1, -3.6], [-7, -8.4], [-14.6, -8.6], [-20.4, -14.4]], 3.2, M.ivory, 0.6, 6.2); for (const [x, y] of [[-6, -7.4], [-9.4, -8.6], [-12.8, -8.8]]) for (let j = -3; j <= 3; j += 0.5) { const q = c.hp(x + j * 0.2, y + j); g.px(q[0], q[1], { tone: -0.24, own: true }); }
    if (p.e2 > 0) for (let i = 0; i < 6; i++) { const q = c.hp(16 + Math.sin(i * 1.4 + p.e2 * 5) * (1 + i * 0.3), -1 - p.e2 * (2 + i * 2)); g.px(q[0], q[1], { air: true, em: alpha("#d8dcec", 0.6 - i * 0.07) }); }
  },

  front: (c) => {
    // the breath: a cone of fire, white at the teeth, tearing into orange and red
    const { g, p } = c, m = mouth(c); if (!(p.e > 0)) return;
    const len = Math.min(5 + p.e * 18, 40 - m[0]);
    for (let k = 0; k < len; k++) {
      const w = 1.2 + k * 0.46, u = k / len;
      for (let j = -Math.ceil(w); j <= Math.ceil(w); j++) {
        const d = Math.abs(j) / w, n = rnd(k * 7.3 + j * 3.1 + p.t * 5.7);
        if (d > 1 || (u > 0.55 && n < (u - 0.55) * 1.6) || (d > 0.7 && n < 0.35)) continue;
        g.px(m[0] + k, m[1] + j + Math.sin(k * 0.5 + p.t * 2) * u * 1.5, { make: true, em: d < 0.3 && u < 0.5 ? FIRE[0] : d < 0.62 && u < 0.8 ? (n > 0.5 ? "#ffd25c" : FIRE[1]) : FIRE[2] });
      }
    }
    glow(c, m[0] + 4, m[1], 8, "#ff8a2a", 0.9 * p.fl, 9);
  },
  // Awakened: both wings open all the time, their edges burning, and a crown of light round the antlers.
  wake: (c) => { c.p.wb = Math.max(c.p.wb, 0.9 + 0.1 * Math.sin((c.p.t / 8) * TAU)); },
  wakeFront: (c) => {
    const { g, p, look } = c, [c0, c1] = look!.cols;
    for (let k = 0; k < 14; k++) { const a = Math.PI * (1.02 + (k / 13) * 0.96), q = c.hp(Math.cos(a) * 13 - 2, Math.sin(a) * 13 - 2), l = k % 2 ? 1 : 3 + Math.round(Math.sin((p.t / 8) * TAU + k)); for (let j = 0; j < l; j++) g.px(q[0] + Math.cos(a) * j, q[1] + Math.sin(a) * j, { air: true, empty: true, em: j ? c1 : c0 }); }
  },
};

/** An open hand with three claws. */
function talon(c: Ctx, side: number) {
  const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA, l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1, d: Pt = [(h[0] - e[0]) / l, (h[1] - e[1]) / l];
  g.blob(h[0], h[1], 2.5, 2.4, M.scale);
  if (!side && c.p.grip) { for (const s of [-1, 0.6]) g.px(h[0] + s, h[1] + 1, { em: "#0a144880" }); return; }
  for (const s of [-1.8, 0, 1.8]) g.limb(h[0] + d[0] * 2 - d[1] * s, h[1] + d[1] * 2 + d[0] * s, h[0] + d[0] * 4.6 - d[1] * s * 1.4, h[1] + d[1] * 4.6 + d[0] * s * 1.4, 0.9, 0.5, M.horn);
}
