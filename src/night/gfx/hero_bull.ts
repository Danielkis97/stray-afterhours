// Brawler, the berserker: a slab of a bull in a white vest and red trunks, a champion's belt, red gloves, a gold
// ring in the nose.
import { type Hero, type Ctx, type HPose, type Pt, tones, chain, glow, spark, panel, seam, band, leg, alpha, TAU } from "./hero";

function glove(c: Ctx, side: number, hit: number) {
  const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA, l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1, d: Pt = [(h[0] - e[0]) / l, (h[1] - e[1]) / l];
  // taped wrist, white cuff, the glove with its thumb
  g.blob(h[0] - d[0] * 2.6, h[1] - d[1] * 2.6, 2.6, 2.6, M.white);
  g.blob(h[0] + d[0] * 1.2, h[1] + d[1] * 1.2, 3.7, 3.5, M.glove);
  g.blob(h[0] + d[0] * 0.2 - d[1] * 2.4, h[1] + d[1] * 0.2 + d[0] * 2.4, 1.7, 1.6, M.glove);
  if (hit > 0) {
    const x = Math.round(h[0] + d[0] * 5.5), y = Math.round(h[1] + d[1] * 5.5), r = Math.round(2 + hit * 3);
    spark(c, x, y, r, "#fff6c8", "#ff7a5a");
    for (let k = 0; k < 6; k++) { const a = k * (TAU / 6) + 0.4; g.px(x + Math.cos(a) * (r + 2), y + Math.sin(a) * (r + 2), { air: true, em: "#ffd25c" }); g.px(x + Math.cos(a) * (r + 3.4), y + Math.sin(a) * (r + 3.4), { air: true, em: alpha("#ff7a5a", 0.8) }); }
    glow(c, x, y, r + 2, "#ff7a5a", 0.7 * hit, 9);
  }
}

export const BULL: Hero = {
  build: { leg: 10.8, torso: 11.4, hip: 5.7, chest: 7.6, arm: 12.4, armR: 3, legR: 2.8, hrx: 8.6, hry: 7.4, neck: 4.2, shW: 6.5, hipW: 2.7, stoop: 0.05, foot: 4.8 },
  aura: ["#fff6c8", "#ff7a5a", "#c8261a"],
  rim: "#ff8a6a",
  mats: (g) => {
    const hide = g.mat(tones("#7a5444", "#1e0c2a", "#ffcfa0", 0.82, 0.45)), trunks = g.mat(tones("#c62f34", "#3a0a2c", "#ffc0a0", 0.8, 0.45));
    return {
      hide, top: hide, arm: hide, hand: hide, hips: trunks, leg: trunks, shin: hide, trunks, shoe: g.mat(tones("#26222c", "#08060c", "#a098c0", 0.8, 0.5), 2), sole: g.mat(tones("#e8e2ea")),
      white: g.mat(tones("#f4f0e8", "#4a4470", "#ffffff", 0.7, 0.5)), muzzle: g.mat(tones("#c79a88", "#4a2040", "#ffe6d0", 0.78, 0.5)), horn: g.mat(tones("#f0e6c8", "#4a3040", "#ffffff", 0.85, 0.5), 2),
      glove: g.mat(tones("#e0363a", "#4a0a2c", "#ffc8c0", 0.8, 0.6), 4), gold: g.mat(tones("#f4c23e", "#5a2a14"), 4), dark: g.mat(tones("#2a1c22")),
    };
  },
  stance: { ax: 9.4, ay: 2.6, bx: 3.4, by: 3, py: 0.6 },
  carry: (u) => ({ ax: 9 + 1.2 * Math.cos(u * TAU), ay: 2.6 + 0.6 * Math.sin(u * 2 * TAU), bx: 3.4 - 1.2 * Math.cos(u * TAU), by: 3 }),

  back: (c) => {
    const { p, M } = c, t0 = c.tp(-5.2, 1);
    const pts = chain(c, t0[0], t0[1], Math.PI * 0.86, 6, 2.2, 0.9, 0.7, () => M.hide, (a) => 0.16 + 0.26 * Math.sin(p.tail + a * 3));
    const e = pts[pts.length - 1]; c.g.blob(e[0], e[1] + 1, 1.7, 2.2, M.dark);
  },

  leg: (c, side) => {
    // boxing boots laced up the shin
    leg(c, side);
    const k = side ? c.KB : c.KA, a = side ? c.FB : c.FA, { g, M } = c;
    g.limb(k[0] + (a[0] - k[0]) * 0.45, k[1] + (a[1] - k[1]) * 0.45, a[0], a[1] - 0.4, 2.7, 2.5, M.shoe, 0.9);
    for (const t of [0.55, 0.78]) g.px(k[0] + (a[0] - k[0]) * t + 1, k[1] + (a[1] - k[1]) * t, { em: "#f4f0e8" });
    return true;
  },

  torso: (c) => {
    const { g, M, B } = c;
    // White vest over the hide: wide straps, the pecs and the gut marked under the cloth.
    panel(c, M.white, true, -3.8, 5, 0.02, -0.02, 0, B.torso - 1.8);
    panel(c, M.white, true, -3.2, -0.8, 0, 0, B.torso - 1.8); panel(c, M.white, true, 2.6, 4.6, 0, 0, B.torso - 1.8);
    for (let a = -3; a <= 4.4; a += 0.5) { const q = c.tp(a, 6.4 + Math.abs(a - 0.7) * 0.18); g.px(q[0], q[1], { tone: -0.14, own: true }); }
    seam(c, 0.8, 0, 3.6, 6.2, -0.1);
    // Champion's belt: a gold plate the size of a dinner dish.
    g.begin(3.4);
    band(c, 2.4, M.gold, 2, 0.3);
    g.begin(3.7);
    const pl = c.tp(1, 2.5); g.blob(pl[0], pl[1], 3.3, 2.9, M.gold);
    g.px(pl[0], pl[1], { em: "#e8343c" }); g.px(pl[0] - 1, pl[1], { em: "#ff8a8a" }); g.px(pl[0], pl[1] - 1, { em: "#ff8a8a" }); g.px(pl[0] + 1, pl[1] + 1, { em: "#a8141c" });
    for (const a of [-3.6, 5]) { const q = c.tp(a, 2.5); g.px(q[0], q[1], { tone: -0.3 }); }
  },

  sleeve: (c, side) => {
    // the shoulder and the bicep stand out
    const { g, M } = c, s = side ? c.SB : c.SA, e = side ? c.EB : c.EA;
    g.blob(s[0], s[1] + 0.4, 3.7, 3.5, M.hide);
    g.px((s[0] + e[0]) / 2 + 1, (s[1] + e[1]) / 2, { tone: -0.12 });
  },

  head: (c) => {
    const { g, p, M, H, hp, B } = c, tilt = p.tilt;
    const horn = (s: number) => { const a = hp(s * 5.6 + 0.4, -4.6), b = hp(s * 11 + 0.4, -6.4), d = hp(s * 12.2 + 0.4, -12.4); g.limb(a[0], a[1], b[0], b[1], 2.3, 1.9, M.horn); g.limb(b[0], b[1], d[0], d[1], 1.9, 0.5, M.horn); g.px(a[0], a[1], { tone: -0.3 }); g.px(a[0] + s, a[1] + 1, { tone: -0.3 }); };
    g.begin(4.4);
    horn(1);
    const fe = hp(8.6, -1.4); g.blob(fe[0], fe[1], 2.2, 1.6, M.hide);
    g.begin(5);
    g.blob(H[0], H[1], B.hrx, B.hry, M.hide, tilt);
    const ne = hp(-9, -1.2); g.blob(ne[0], ne[1], 2.6, 1.8, M.hide); g.px(ne[0], ne[1], { tone: -0.2 });
    // A tuft between the horns, a brow like a shelf.
    for (const [x, y] of [[-1.6, -7], [0, -7.6], [1.6, -7.2], [0.4, -6.2], [-0.8, -6]]) { const q = hp(x, y); g.px(q[0], q[1], { mat: M.dark, make: true }); }
    g.begin(5.4);
    const bw = hp(2.4, -3.2); g.blob(bw[0], bw[1], 6.6, 1.7, M.hide, tilt - 0.08);
    // Small red eyes in its shadow.
    for (const ex of [-1.2, 5]) {
      const q = hp(ex, -1.2), x = Math.round(q[0]), y = Math.round(q[1]);
      if (p.blink > 0.5 || p.eye === 2) { g.px(x, y, { em: "#2a0a14" }); g.px(x + 1, y, { em: "#2a0a14" }); continue; }
      g.px(x, y, { em: "#ff5a3a" }); g.px(x + 1, y, { em: p.eye === 1 ? "#ffd27a" : "#ff8a5a" }); g.px(x, y + 1, { em: "#c8261a" }); g.px(x + 1, y + 1, { em: "#ff5a3a" });
      if (p.eye === 1) glow(c, x + 1, y, 2, "#ff5a3a", 0.4, 7);
    }
    // Broad pale muzzle, flared nostrils, the ring.
    g.begin(5.3);
    const mz = hp(5.6, 3.6); g.blob(mz[0], mz[1], 5.6, 3.9, M.muzzle, tilt);
    const n0 = hp(4.4, 2.8), n1 = hp(8.4, 2.8);
    g.px(n0[0], n0[1], { em: "#3a1420" }); g.px(n0[0], n0[1] + 1, { em: "#3a1420" }); g.px(n1[0], n1[1], { em: "#3a1420" }); g.px(n1[0], n1[1] + 1, { em: "#3a1420" });
    const m = hp(4.4, 6); for (let k = 0; k < 5; k++) g.px(m[0] + k, m[1], { em: "#5a2030" });
    if (p.mo > 0.4) for (let k = 0; k < 4; k++) g.px(m[0] + k, m[1] + 1, { em: k % 2 ? "#ffffff" : "#7a1024" });
    g.begin(5.7);
    for (const [x, y] of [[5.2, 4.6], [5, 5.8], [5.8, 6.8], [7, 6.8], [7.8, 5.8], [7.6, 4.6]]) { const q = hp(x, y); g.px(q[0], q[1], { mat: M.gold, make: true }); }
    // Steam from the nostrils when the blood is up.
    if (p.e2 > 0) for (let k = 0; k < 6; k++) { const u = (p.e2 + k * 0.17) % 1; g.px(n1[0] + 2 + u * 6, n1[1] + 1 - u * 3 + Math.sin(k * 2) * 1.2, { air: true, em: alpha("#ffffff", 0.6 - u * 0.5) }); g.px(n1[0] + 2 + u * 5, n1[1] + 2 - u * 2, { air: true, em: alpha("#ffffff", 0.4 - u * 0.3) }); }
    g.begin(5.8);
    horn(-1);
  },

  farHand: (c) => { glove(c, 1, c.p.e); return true; },
  nearHand: (c) => { glove(c, 0, c.p.fl); return true; },

  // Jab with the lead glove, the big cross behind it, then an uppercut that lifts both feet off the floor.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { ax: 8.6, ay: 1.6, bx: 11.4, by: -0.4, bb: -1, e: 1, lean: 0.12, px: 1, py: 0.6, eye: 1, gx: 4.6, e2: 0.2 },
      { ax: 9, ay: 2.2, bx: 5, by: 2.6, lean: 0.02, py: 0.8, eye: 1, e2: 0.5 },
      { ax: 13.4, ay: 0.4, ab: -1, bx: 1.4, by: 3.4, fl: 1.2, lean: 0.3, px: 2.8, py: 1.2, eye: 1, mo: 1, fx: -4.6, gx: 6, hx: 1, cloth: -1, tail: 2, e2: 0.7 },
      { ax: 11, ay: 1.6, ab: -1, bx: 2.4, by: 6, lean: 0.24, px: 2.4, py: 2.8, eye: 1, mo: 1, fx: -4.6, gx: 6, e2: 0.9 },
      { ax: 6, ay: 3.4, bx: 8.4, by: -9.4, bb: -1, e: 1.3, lean: -0.08, px: 2.6, py: -0.6, air: 2.6, eye: 1, mo: 1, fx: -3.4, fy: 0.8, fa: 0.7, gx: 5, gy: 1.6, ga: 0.6, hy: -0.8, tail: -2, e2: 0.3 },
      { ax: 6.4, ay: 3.6, bx: 8, by: -9, bb: -1, lean: -0.06, px: 2.4, air: 1.4, eye: 1, fx: -3.4, fa: 0.5, gx: 5, ga: 0.4, hy: -0.6, e2: 0.6 },
      { ax: 8.6, ay: 2.8, bx: 5, by: 0, py: 1.6, lean: 0.06, px: 1.4, eye: 3 },
      { ax: 9.4, ay: 2.6, bx: 3.4, by: 3, py: 0.6 },
    ][i] as HPose),
  },
  // Bangs its gloves together and snorts.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.abs(Math.sin(k * TAU)); return { ax: 9.4 - s * 1.4, ay: 2.6 + s * 1.6, bx: 3.4 + s * 3.2, by: 3 + s * 1.2, fl: i === 2 || i === 6 ? 0.5 : 0, e2: k, py: 0.6 + s * 0.6, eye: 1, t: i }; },
  },
  ult: (i) => ({ e2: (i / 10) % 1, eye: 1, mo: 1 }),
};
