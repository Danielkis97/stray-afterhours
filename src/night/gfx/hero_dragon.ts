// Wyrm, the elementalist: a teal dragon on two legs, gold on the shoulder and wrists, coral wings folded on its back
// until it needs them, and a furnace behind its teeth.
import { type Hero, type Ctx, type HPose, type Pt, tones, chain, eye, glow, hand, tri, panel, alpha, TAU, rnd, leg } from "./hero";

const FIRE: [string, string, string] = ["#fff6c8", "#ffb04a", "#e8501e"];
const mouth = (c: Ctx): Pt => c.hp(13.6, 3.8 + c.p.mo * 0.8);

function wing(c: Ctx, root: Pt, s: number, k: number) {
  // one wing: arm, two fingers, coral membrane between them. s: 1 near (to the back), -1 far; k its size
  const { g, p, M } = c, w = p.wb, f = Math.sin(p.t * 0.9) * w * 1.2;
  const W: Pt = [root[0] - s * (4 + 5 * w) * k, root[1] - (7 + 4 * w) * k];
  const T1: Pt = [W[0] - s * (5 + 7 * w) * k, W[1] - (1 + 5 * w) * k + f], T2: Pt = [W[0] - s * (6 + 4 * w) * k, W[1] + (7 - 2 * w) * k + f * 0.5], T3: Pt = [root[0] - s * (4 + 2 * w) * k, root[1] + (6 - w) * k];
  const fix = (a: Pt, b: Pt, d: Pt) => (((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])) * s > 0 ? [a, b, d] : [a, d, b]);
  g.slab(fix(W, T1, T2), M.wing, 1); g.slab(fix(W, T2, T3), M.wing, 1); g.slab(fix(root, W, T3), M.wing, 1);
  g.limb(root[0], root[1], W[0], W[1], 1.4, 1.1, M.scale); g.limb(W[0], W[1], T1[0], T1[1], 1, 0.5, M.scale); g.limb(W[0], W[1], T2[0], T2[1], 0.9, 0.5, M.scale);
  g.blob(W[0], W[1] - 0.6, 1.2, 1.2, M.horn);
}

export const DRAGON: Hero = {
  build: { leg: 11.6, torso: 10.6, hip: 5.6, chest: 6.3, arm: 10.8, armR: 2.3, legR: 2.6, hrx: 7.6, hry: 6.8, neck: 5.2, shW: 5, hipW: 2.5, foot: 4.4 },
  aura: ["#fff6c8", "#ffb04a", "#4ab0a0"],
  rim: "#7ae0ff",
  mats: (g) => {
    const scale = g.mat(tones("#3fae9c", "#101a4a", "#d8ffe0", 0.8, 0.5), 1);
    return {
      scale, top: scale, arm: scale, hand: scale, hips: scale, leg: scale, shoe: scale,
      belly: g.mat(tones("#f2dc98", "#5a3a3a", "#fffbe0", 0.75, 0.5)), gold: g.mat(tones("#eab23c", "#5a2a14", "#fff6c0", 0.8, 0.6), 4), horn: g.mat(tones("#f0e6c8", "#4a3040", "#ffffff", 0.85, 0.5), 2),
      wing: g.mat(tones("#d8644e", "#3a0e3a", "#ffd0a8", 0.8, 0.45)), dark: g.mat(tones("#1a4a50", "#060a20", "#8ad8d0", 0.8, 0.4)),
    };
  },
  stance: { ax: 5.4, ay: 7.4, bx: 1.4, by: 7.6, wb: 0.12 },
  carry: (u) => ({ wb: 0.45 + 0.15 * Math.sin(u * 2 * TAU), ax: 3 - 3.4 * Math.cos(u * TAU), ay: 6.6, hx: 1.2 }),

  back: (c) => {
    const { g, p, M, B } = c;
    // Far wing shows past the head when spread; near wing on the back.
    g.bias = -0.16;
    if (p.wb > 0.3) wing(c, c.tp(2.4, B.torso - 1.6), -1, 0.8);
    g.bias = 0;
    g.begin(0.8);
    wing(c, c.tp(-3.6, B.torso - 2.2), 1, 1);
    // A heavy tail, ridged along the top, an arrowhead at the tip.
    g.begin(1.2);
    const t0 = c.tp(-4.8, 0.2);
    const pts = chain(c, t0[0], t0[1], Math.PI - 0.5, 9, 2.5, 3, 0.9, () => M.scale, (a) => 0.22 + 0.2 * Math.sin(p.tail * 1.1 + a * 3) + a * 0.14);
    for (let i = 1; i < pts.length - 1; i += 2) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, r = 3 - i * 0.24;
      tri(c, [a[0] + (dy / l) * r, a[1] - (dx / l) * r], [b[0] + (dy / l) * r * 0.8, b[1] - (dx / l) * r * 0.8], [(a[0] + b[0]) / 2 + (dy / l) * (r + 2.2), (a[1] + b[1]) / 2 - (dx / l) * (r + 2.2)], M.horn, 0.7);
    }
    const e = pts[pts.length - 1], q = pts[pts.length - 2], ux = e[0] - q[0], uy = e[1] - q[1], l = Math.hypot(ux, uy) || 1;
    tri(c, [e[0] - (uy / l) * 2.6, e[1] + (ux / l) * 2.6], [e[0] + (uy / l) * 2.6, e[1] - (ux / l) * 2.6], [e[0] + (ux / l) * 4.4, e[1] + (uy / l) * 4.4], M.horn, 0.9);
  },

  leg: (c, side) => {
    // clawed feet, no boots
    leg(c, side);
    const a = side ? c.FB : c.FA, pitch = side ? c.p.ga : c.p.fa;
    for (const k of [-1.2, 0.2, 1.4]) c.g.px(a[0] + Math.cos(pitch) * 5.4, a[1] + Math.sin(pitch) * 5.4 + k * 0.8 + 0.4, { mat: c.M.horn, make: true });
    return true;
  },

  torso: (c) => {
    const { g, p, M, B } = c;
    // Plated belly, a harness with a blue stone; the throat glows before the fire comes.
    panel(c, M.belly, true, 0, 4.9, 0.02, -0.02, 0, B.torso + 0.6);
    for (let b = 1.4; b < B.torso; b += 2) for (let a = 0; a <= 4.9; a += 0.5) { const q = c.tp(a, b); g.px(q[0], q[1], { tone: -0.2, own: true }); }
    for (const [a, b] of [[-3.6, 6], [-2.4, 4.4], [-4, 3], [-2.8, 8]]) { const q = c.tp(a, b); g.px(q[0], q[1], { tone: -0.14, own: true }); g.px(q[0] + 1, q[1], { tone: 0.1, own: true }); }
    if (p.wk > 0) { const th = c.tp(2.6, B.torso - 0.6); for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) g.px(th[0] + i, th[1] + j, { em: alpha(j === 0 ? "#ffd25c" : "#ff8a2a", 0.4 + 0.5 * p.wk), own: true }); glow(c, th[0], th[1], 4, "#ff8a2a", 0.6 * p.wk, 7); }
    g.begin(3.4);
    const s0 = c.tp(-4.4, B.torso - 1.6), s1 = c.tp(4.8, 2.4);
    g.limb(s0[0], s0[1], s1[0], s1[1], 1.1, 1.1, M.gold, 0.5);
    const gm = c.tp(1, 5.6); g.blob(gm[0], gm[1], 1.9, 1.9, M.gold); g.px(gm[0], gm[1], { em: "#5ad8ff" }); g.px(gm[0] - 1, gm[1] - 1, { em: "#e8ffff" });
  },

  sleeve: (c, side) => {
    // a gold bracer on each wrist, a spiked pauldron on the near shoulder
    const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA, s = c.SA;
    g.blob(e[0] + (h[0] - e[0]) * 0.66, e[1] + (h[1] - e[1]) * 0.66, 2.5, 2.5, M.gold);
    if (!side) { g.blob(s[0] - 0.4, s[1] - 0.6, 3.5, 3.1, M.gold); tri(c, [s[0] - 2.6, s[1] - 2.4], [s[0] + 0.4, s[1] - 3.2], [s[0] - 2.6, s[1] - 6.6], M.gold, 0.8); }
  },

  head: (c) => {
    const { g, p, M, H, hp, B } = c, tilt = p.tilt;
    const horn = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) => { const a = hp(x0, y0), b = hp(x1, y1), d = hp(x2, y2); g.limb(a[0], a[1], b[0], b[1], 1.9, 1.4, M.horn); g.limb(b[0], b[1], d[0], d[1], 1.4, 0.4, M.horn); };
    g.begin(4.4);
    horn(1, -5.4, -3.6, -9.4, -8.6, -11.4);
    g.begin(5);
    g.blob(H[0], H[1], B.hrx, B.hry, M.scale, tilt);
    // Frill at the jaw, a ridge of spines over the skull.
    tri(c, hp(-5.6, 1), hp(-3, 5.4), hp(-10.4, 4.6), M.scale, 0.9); tri(c, hp(-6.6, -1.6), hp(-5, 2.6), hp(-11.4, 0.4), M.scale, 0.9);
    for (const k of [0, 1, 2]) tri(c, hp(-6.4 + k * 2.6, -5.4 - k * 0.5), hp(-4.2 + k * 2.6, -6.2 - k * 0.3), hp(-6.8 + k * 2.6, -9 - k * 0.4), M.horn, 0.7);
    // Long snout and a pale lower jaw that drops open.
    g.begin(5.2);
    const j0 = hp(3.2, 4.8), j1 = hp(11, 5 + p.mo * 2.6);
    g.limb(j0[0], j0[1], j1[0], j1[1], 1.9, 1.3, M.belly);
    g.begin(5.4);
    const s0 = hp(3, 1.4), s1 = hp(11.8, 2.4);
    g.limb(s0[0], s0[1], s1[0], s1[1], 3.6, 2.8, M.scale);
    const no = hp(13, 0.8); g.px(no[0], no[1], { em: "#0c2a36" }); g.px(no[0] - 1, no[1] - 1, { tone: 0.16 });
    for (const k of [5.4, 7.6, 9.8, 11.8]) { const q = hp(k, 4.8); g.px(q[0], q[1], { em: "#ffffff" }); }
    if (p.mo > 0.4) { for (let k = 5; k < 12; k++) { const q = hp(k, 5.2 + p.mo); g.px(q[0], q[1], { em: k < 8 ? "#ffd25c" : "#ff7a2a" }); } glow(c, hp(9, 5)[0], hp(9, 5)[1], 4, "#ff8a2a", 0.6, 8); }
    // Amber slit eye under a spiked brow.
    eye(c, hp(0.4, -2.8), 3, 3, "#ffb020", { white: "#ffe890", slit: true });
    tri(c, hp(-1.6, -4.6), hp(4.4, -3.4), hp(-0.6, -6.2), M.dark, 0.7);
    for (const [x, y] of [[-3.6, 0.6], [-2.2, 2], [-4.4, 2.6], [0, 2.4]]) { const q = hp(x, y); g.px(q[0], q[1], { tone: -0.14 }); }
    g.begin(5.7);
    horn(-3.4, -5, -8.4, -8.6, -13, -10);
    // smoke from the nostrils after a breath
    if (p.e2 > 0) for (let k = 0; k < 6; k++) g.px(no[0] + 1 + Math.sin(k * 1.4 + p.e2 * 5) * (1 + k * 0.3), no[1] - 1 - p.e2 * (2 + k * 2), { air: true, em: alpha("#d8dcec", 0.5 - k * 0.06) });
  },

  farHand: (c) => { hand(c, 1, 2); for (const k of [-1, 0, 1]) c.g.px(c.HB[0] + 2.2, c.HB[1] + k * 1.2 + 0.6, { mat: c.M.horn, make: true }); return true; },
  nearHand: (c) => { hand(c, 0, 2.3); for (const k of [-1, 0, 1]) c.g.px(c.HA[0] + 2.4, c.HA[1] + k * 1.3 + 0.8, { mat: c.M.horn, make: true }); return true; },

  front: (c) => {
    // the breath: a cone of fire, white at the teeth, tearing into orange and red
    const { g, p } = c, m = mouth(c);
    if (!(p.e > 0)) return;
    const len = 5 + p.e * 16;
    for (let k = 0; k < len; k++) {
      const w = 0.9 + k * 0.42, u = k / len;
      for (let j = -Math.ceil(w); j <= Math.ceil(w); j++) {
        const d = Math.abs(j) / w, n = rnd(k * 7.3 + j * 3.1 + p.t * 5.7);
        if (d > 1 || (u > 0.55 && n < (u - 0.55) * 1.6) || (d > 0.7 && n < 0.35)) continue;
        g.px(m[0] + k, m[1] + j + Math.sin(k * 0.5 + p.t * 2) * u * 1.5, { make: true, em: d < 0.3 && u < 0.5 ? FIRE[0] : d < 0.62 && u < 0.8 ? (n > 0.5 ? "#ffd25c" : FIRE[1]) : FIRE[2] });
      }
    }
    glow(c, m[0] + 4, m[1], 8, "#ff8a2a", 0.9 * p.fl, 9);
  },

  // Rears back with the chest swelling and the wings opening, then throws its whole body behind the flame.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { lean: -0.16, hx: -1.6, hy: -0.8, br: 2, wb: 0.6, ax: 2, ay: 7, bx: -1, by: 7, wk: 0.5, eye: 1, tail: 1 },
      { lean: -0.24, hx: -2.2, hy: -1.2, br: 3, wb: 0.95, ax: 0, ay: 6, bx: -3, by: 6, wk: 1, eye: 1, py: 0.6, tail: 2 },
      { lean: 0.24, px: 1.6, hx: 1.4, hy: 0.6, mo: 1, e: 0.3, fl: 1, wb: 1, ax: 6, ay: 6, bx: 4, by: 6.4, fx: -4.2, gx: 5, eye: 1, wk: 0.6, cloth: -1, tail: -1 },
      { lean: 0.27, px: 1.8, hx: 1.6, hy: 0.6, mo: 1, e: 0.62, fl: 1, wb: 0.9, ax: 6, ay: 6, bx: 4, by: 6.4, fx: -4.2, gx: 5, eye: 1, wk: 0.4, tail: -1.5 },
      { lean: 0.27, px: 1.8, hx: 1.6, hy: 0.6, mo: 1, e: 1, fl: 1, wb: 0.8, ax: 6, ay: 6, bx: 4, by: 6.4, fx: -4.2, gx: 5, eye: 1, tail: -1 },
      { lean: 0.22, px: 1.4, hx: 1.2, hy: 0.4, mo: 1, e: 0.7, fl: 0.6, wb: 0.6, ax: 5.6, ay: 6.6, bx: 3, by: 7, fx: -4, gx: 4.6, eye: 1 },
      { lean: 0.1, px: 0.6, hx: 0.6, mo: 0.5, wb: 0.4, e2: 0.4, eye: 3 },
      { wb: 0.2, e2: 1, eye: 3 },
    ][i] as HPose),
  },
  // Stretches both wings out to their full span and folds them again.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.sin(k * Math.PI); return { wb: 0.12 + 0.88 * s, hy: -s, tilt: -0.1 * s, br: 2 * s, ax: 5.4 - 3 * s, ay: 7.4 - s, bx: 1.4 - 3 * s, by: 7.6 - s, tail: 2 * Math.sin(k * TAU), eye: s > 0.5 ? 2 : 0, t: i }; },
  },
  ult: (i) => ({ wb: i >= 3 ? 1 : 0.3, mo: i >= 3 ? 1 : 0 }),
};
