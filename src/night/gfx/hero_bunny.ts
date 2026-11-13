// The Don, the duck boss: a white rabbit in a pinstripe suit and fedora, cigar in the teeth, a rubber duck in the paw.
import { type Hero, type Ctx, type HPose, type Pt, tones, eye, glow, spark, hand, panel, seam, alpha, TAU } from "./hero";

// A rubber duck with its belly on (x, y), turned by rot, squeezed by sq.
function duck(c: Ctx, x: number, y: number, rot = 0, sq = 0) {
  const { g, M } = c, co = Math.cos(rot), si = Math.sin(rot), q = (dx: number, dy: number): Pt => [x + dx * co - dy * si, y + dx * si + dy * co];
  const b = q(0, -2.6 + sq * 0.6), h = q(1.9, -5.8 + sq * 1.4), bk = q(4.4, -5.5 + sq * 1.4), tl = q(-3.2, -4 + sq);
  g.blob(tl[0], tl[1], 1.2, 1, M.duck);
  g.blob(b[0], b[1], 3.4 + sq * 0.7, 2.8 - sq * 0.8, M.duck, rot);
  g.blob(h[0], h[1], 2.2, 2.1, M.duck);
  g.blob(bk[0], bk[1], 1.5, 0.95, M.beak, rot);
  const e = q(2.5, -6.4 + sq * 1.4); g.px(e[0], e[1], { em: "#14111f" });
  const w = q(-0.6, -2.4 + sq * 0.6); g.px(w[0], w[1], { tone: -0.16 }); g.px(w[0] + 1, w[1] + 1, { tone: -0.16 }); g.px(w[0] - 1, w[1], { tone: -0.16 });
}

export const BUNNY: Hero = {
  build: { leg: 12, torso: 10.2, hip: 5.1, chest: 5.8, arm: 10.8, armR: 2.15, legR: 2.25, hrx: 8.3, hry: 7.5, neck: 5.2, shW: 4.8, hipW: 2.2 },
  aura: ["#ffffff", "#bff0ff", "#4aa8f0"],
  rim: "#8fb4ff",
  mats: (g) => {
    const fur = g.mat(tones("#f4f0fa", "#5a4a8a", "#ffffff", 0.62, 0.6)), suit = g.mat(tones("#51407a", "#120c2a", "#c0b0f8", 0.8, 0.42));
    return {
      fur, hand: fur, top: suit, arm: suit, suit, hips: suit, leg: suit, shoe: g.mat(tones("#1c1824", "#06040c", "#a8a0c8", 0.8, 0.5), 3), sole: g.mat(tones("#e8e4f0")),
      pink: g.mat(tones("#f29ab4", "#6a2a5a")), shirt: g.mat(tones("#cc3440", "#3a0a2c")), hat: g.mat(tones("#33284e", "#0c081c", "#a898e0", 0.8, 0.4)), red: g.mat(tones("#d0343c", "#3a0a2a")),
      gold: g.mat(tones("#f4c23e", "#5a2a14"), 3), duck: g.mat(tones("#fbd23a", "#8a4a10", "#fffbe0", 0.7, 0.6), 2), beak: g.mat(tones("#f08a24", "#6a2a10")), cigar: g.mat(tones("#7a4a2a", "#1c0e14")),
    };
  },
  stance: { ax: 6.8, ay: 5.4, bx: -2.6, by: 8.4 },
  carry: (u) => ({ ax: 6.4 - 0.8 * Math.cos(u * TAU), ay: 5 + 0.5 * Math.sin(u * 2 * TAU), wk: 0.25 + 0.25 * Math.sin(u * 2 * TAU) }),

  back: (c) => {
    const { g, p, M, P } = c;
    const t = c.tp(-5.8, 0.6); g.blob(t[0], t[1], 2.5, 2.4, M.fur);
    // the vent of the jacket
    g.bias = -0.14;
    const a = c.tp(-3.4, 1.6); g.limb(a[0], a[1], P[0] - 4.6 - p.cloth * 1.8, -9.2, 2.6, 2.2, M.suit, 0.8);
    g.bias = 0;
  },

  torso: (c) => {
    const { g, M, B } = c;
    // Red shirt in the V of the lapels, pinstripes, a heavy gold chain, two rows of buttons.
    panel(c, M.shirt, true, 4.2, -0.9, -0.54, 0.46, 4.8);
    for (const a of [-4.4, -2.6, 4.6]) seam(c, a, 0, 0.6, B.torso - 0.6, 0.15);
    seam(c, -0.9, 0, 0.6, 4.4, 0.15); seam(c, 3, 0, 0.6, 4.4, 0.15);
    const v = c.tp(1.65, 4.8), l = c.tp(-2.4, B.torso + 0.6), r = c.tp(5.1, B.torso + 0.2);
    g.line(v[0], v[1], l[0], l[1], { tone: 0.24, own: true }); g.line(v[0] - 1, v[1], l[0] - 1, l[1], { tone: -0.16, own: true });
    g.line(v[0], v[1], r[0], r[1], { tone: 0.2, own: true });
    for (const [a, b] of [[0.2, 8.6], [0.9, 7.6], [1.7, 7.2], [2.5, 7.6], [3.2, 8.6]]) { const q = c.tp(a, b); g.px(q[0], q[1], { mat: M.gold }); }
    const pd = c.tp(1.7, 6.2); g.rect(pd[0] - 0.5, pd[1], 2, 2, { mat: M.gold });
    for (const [a, b] of [[0.3, 3.6], [2.9, 3.6], [0.3, 1.8], [2.9, 1.8]]) { const q = c.tp(a, b); g.px(q[0], q[1], { mat: M.gold }); }
    const sq = c.tp(-3, 7.8); g.px(sq[0], sq[1], { em: "#ffffff" }); g.px(sq[0] + 1, sq[1], { em: "#f0c8d8" });
  },

  sleeve: (c, side) => {
    // a white cuff with a gold link
    const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA;
    g.blob(e[0] + (h[0] - e[0]) * 0.78, e[1] + (h[1] - e[1]) * 0.78, 2.4, 2.4, M.fur);
    if (!side) g.px(e[0] + (h[0] - e[0]) * 0.78 - 1, e[1] + (h[1] - e[1]) * 0.78, { mat: M.gold });
  },

  head: (c) => {
    const { g, p, M, H, hp, B } = c, tilt = p.tilt;
    // Far ear straight up behind the hat.
    g.begin(4.4);
    const f0 = hp(3.6, -6), f1 = hp(5.8 + p.ear * 0.6, -18);
    g.limb(f0[0], f0[1], f1[0], f1[1], 2.4, 1.7, M.fur); g.line(f0[0] + 0.4, f0[1] - 2.5, f1[0], f1[1] + 2.5, { mat: M.pink });
    g.begin(5);
    g.blob(H[0], H[1], B.hrx, B.hry, M.fur, tilt);
    const ck = hp(-5.6, 3.6), ck2 = hp(6.6, 3.8); g.blob(ck[0], ck[1], 3.1, 2.7, M.fur); g.blob(ck2[0], ck2[1], 2.6, 2.4, M.fur);
    // Near ear: up, then folded over at the tip.
    g.begin(5.2);
    const n0 = hp(-4.2, -6), n1 = hp(-6.6, -14.4), n2 = hp(-11.8 - p.ear * 1.2, -11.6 - Math.max(0, p.ear) * 2);
    g.limb(n0[0], n0[1], n1[0], n1[1], 2.5, 2.2, M.fur); g.limb(n1[0], n1[1], n2[0], n2[1], 2.2, 1.5, M.fur);
    g.line(n0[0] - 0.2, n0[1] - 2.6, n1[0] + 0.4, n1[1] + 1.2, { mat: M.pink });
    // Half-closed boss eyes under dark brows.
    for (const [ex, ey] of [[-1.8, -2], [4.8, -2]]) {
      const q = hp(ex, ey); eye(c, q, 3, 3, "#a8284a", { white: "#fdeef2" });
      if (p.blink < 0.5 && p.eye !== 2) for (let k = 0; k < 3; k++) g.px(Math.round(q[0]) + k, Math.round(q[1]), { em: "#cbc0e8" });
      for (let k = -1; k < 4; k++) g.px(Math.round(q[0]) + k, Math.round(q[1]) - 2 + (p.eye === 1 ? (k > 1 ? 1 : 0) : k < 0 ? 1 : 0), { em: "#3a2e52" });
    }
    // Nose, split lip, the two front teeth.
    const no = hp(7.6, 1.6); g.px(no[0], no[1], { em: "#f07a9a" }); g.px(no[0] - 1, no[1], { em: "#f6a0b8" });
    const m = hp(7.4, 2.8); g.px(m[0], m[1], { em: "#5a3050" }); g.px(m[0] - 1, m[1] + 1, { em: "#5a3050" }); g.px(m[0] + 1, m[1] + 1, { em: "#5a3050" });
    g.px(m[0], m[1] + 2, { em: "#ffffff" }); g.px(m[0] + 1, m[1] + 2, { em: "#f2eefa" });
    // Cigar: a gold band, a live ember, smoke drifting up.
    const c0 = hp(8.6, 4.4), c1 = hp(13.2, 5.2);
    g.begin(5.6);
    g.limb(c0[0], c0[1], c1[0], c1[1], 1, 1, M.cigar); g.px(c0[0] + 1.6, c0[1] + 0.2, { mat: M.gold });
    g.px(c1[0] + 1, c1[1], { make: true, em: "#ff8a2a" }); g.px(c1[0], c1[1], { em: "#ffd27a" });
    glow(c, c1[0] + 1, c1[1], 2, "#ff8a3a", 0.5);
    for (let k = 0; k < 6; k++) { const x = c1[0] + 1 + Math.sin(p.t * 0.9 + k * 1.1) * (0.6 + k * 0.4), y = c1[1] - 2 - k * 2.1; g.px(x, y, { air: true, em: alpha("#e8e2f4", 0.45 - k * 0.06) }); }
    // Fedora low over the brow, red band.
    g.begin(6);
    const br = hp(0.6, -5.3); g.blob(br[0], br[1], 10.9, 2.1, M.hat, tilt, 0.8);
    for (let k = -9; k <= 10; k++) { const q = hp(0.6 + k, -4.2); g.px(q[0], q[1], { tone: -0.18 }); }
    g.begin(6.4);
    const cr = hp(0.2, -9); g.blob(cr[0], cr[1], 6.1, 4.1, M.hat, tilt);
    for (let k = -2; k <= 2; k++) { const q = hp(0.2 + k, -12.2 + Math.abs(k) * 0.3); g.px(q[0], q[1], { tone: -0.22 }); }
    const b0 = hp(-5.4, -6.6), b1 = hp(6, -6.6); g.line(b0[0], b0[1], b1[0], b1[1], { mat: M.red }, 2);
  },

  nearHand: (c) => {
    const { g, p, HA } = c;
    hand(c, 0, 2.2);
    g.begin(6.4);
    if (!(p.e > 0)) duck(c, HA[0] + 0.6, HA[1] - 1.2, 0, p.wk);
    if (p.e2 > 0) {
      // a new duck pops into the paw with a ring of sparkles
      const r = 3 + p.e2 * 5;
      for (let k = 0; k < 6; k++) { const a = k * (TAU / 6) + p.e2; spark(c, Math.round(HA[0] + 0.6 + Math.cos(a) * r), Math.round(HA[1] - 4 + Math.sin(a) * r), 1, "#ffffff", "#bff0ff"); }
    }
    if (p.wk > 0.6) for (const k of [-1, 0, 1]) g.px(HA[0] + 6 + Math.abs(k), HA[1] - 6 + k * 2, { air: true, em: "#ffffffb0" });
    return true;
  },

  front: (c) => {
    // the duck in the air, tumbling, frost glitter in its wake
    const { g, p, HA } = c;
    if (!(p.e > 0 && p.e < 1)) return;
    const x = HA[0] + 3 + p.e * 20, y = HA[1] - 5 - Math.sin(p.e * Math.PI * 0.85) * 9;
    for (let k = 1; k < 6; k++) { const e = p.e - k * 0.06; if (e > 0) g.px(HA[0] + 3 + e * 20, HA[1] - 7 - Math.sin(e * Math.PI * 0.85) * 9 + (k % 2), { air: true, em: alpha(k % 2 ? "#bff0ff" : "#ffffff", 0.9 - k * 0.14) }); }
    duck(c, x, y + 3, p.e * TAU * 1.5);
    glow(c, x, y, 4, "#8ad8ff", 0.5);
  },

  // An underhand lob: the paw swings back low, comes through, and the duck sails off; another one is already there.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { ax: -0.6, ay: 9.6, py: 1.4, lean: -0.06, bx: 1.5, by: 6.4, eye: 1, ear: -0.4 },
      { ax: -3.8, ay: 8.6, py: 2.2, lean: -0.1, bx: 2.4, by: 6, eye: 1, wk: 0.5, ear: -0.8, hx: -0.4 },
      { ax: 5.4, ay: 8, py: 0.8, lean: 0.1, bx: -1, by: 7.6, eye: 1, ear: 0.4 },
      { ax: 9.8, ay: 1.4, lean: 0.2, px: 1.2, bx: -3.4, by: 6.4, eye: 1, mo: 1, e: 0.14, ear: 1, cloth: -0.8, gx: 4.2 },
      { ax: 9.8, ay: -1.8, lean: 0.17, px: 1.2, bx: -3.8, by: 6.4, mo: 1, e: 0.46, ear: 1, cloth: -1, gx: 4.2 },
      { ax: 9, ay: -1, lean: 0.1, px: 0.6, bx: -3, by: 7.4, e: 0.82, eye: 3, ear: 0.4 },
      { ax: 7.6, ay: 3.6, bx: -2.6, by: 8.2, e: 1, e2: 0.4, eye: 3 },
      { ax: 6.8, ay: 5.2, bx: -2.6, by: 8.4, e2: 1, eye: 3 },
    ][i] as HPose),
  },
  // Squeezes the duck twice and listens to it squeak.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.max(0, Math.sin(k * TAU * 2)); return { ax: 6.8, ay: 5.4 - s * 0.6, wk: s, ear: s > 0.6 ? 1 : 0, tilt: 0.08 * Math.sin(k * Math.PI), hx: 0.5 * Math.sin(k * Math.PI), eye: s > 0.5 ? 3 : 0, t: i }; },
  },
};
