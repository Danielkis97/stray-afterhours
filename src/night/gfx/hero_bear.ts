// Ronin, the blademaster: a heavy brown bear in a red haori over dark hakama, straw kasa low over the eyes, katana.
import { type Hero, type Ctx, type HPose, type Pt, tones, eye, spark, hand, tri, panel, band, crescent, leg, TAU } from "./hero";

const dir = (c: Ctx): [Pt, Pt] => { const d: Pt = [Math.cos(c.p.wa), Math.sin(c.p.wa)]; return [d, [d[1], -d[0]]]; };
const at = (o: Pt, d: Pt, k: number, n?: Pt, j = 0): Pt => [o[0] + d[0] * k + (n ? n[0] * j : 0), o[1] + d[1] * k + (n ? n[1] * j : 0)];

export const BEAR: Hero = {
  build: { leg: 11.4, torso: 11, hip: 6, chest: 6.9, arm: 11.6, armR: 2.7, legR: 2.9, hrx: 8.9, hry: 7.6, neck: 4.8, shW: 5.7, hipW: 2.7, foot: 4.8 },
  aura: ["#ffffff", "#d8eaff", "#8ab8ff"],
  rim: "#8ab0ff",
  mats: (g) => {
    const fur = g.mat(tones("#8e5c3a", "#2a1230", "#ffd9a8", 0.8, 0.45)), robe = g.mat(tones("#c2343c", "#3a0a2c", "#ffc0a0", 0.8, 0.45));
    return {
      fur, hand: fur, top: robe, arm: robe, robe, leg: g.mat(tones("#3a3c58", "#100e24", "#a8b4e0", 0.8, 0.4)), shoe: fur, sole: g.mat(tones("#c9a45c")),
      tan: g.mat(tones("#e4bf94", "#5a3040")), dark: g.mat(tones("#2a2030")), white: g.mat(tones("#f6eede", "#4a4068")),
      straw: g.mat(tones("#dcb868", "#4a2a2a", "#fff4c0", 0.75, 0.5)), obi: g.mat(tones("#2c2638", "#0c0a18", "#8a80b0", 0.8, 0.4)),
      gold: g.mat(tones("#f0bc3c", "#5a2a14"), 3), steel: g.mat(tones("#c4cce0", "#20243c", "#ffffff", 0.8, 0.7), 5), saya: g.mat(tones("#4a1a28", "#0c0610", "#d07080", 0.8, 0.4), 2),
    };
  },
  stance: { ax: 5.6, ay: 8.4, wa: 0.74, bx: 0.4, by: 9.4 },
  carry: (u) => ({ ax: -3.2 + 0.8 * Math.cos(u * TAU), ay: 6.2 + 0.4 * Math.sin(u * 2 * TAU), wa: 2.74 + 0.1 * Math.sin(u * TAU), bx: 2.5 + 3 * Math.cos(u * TAU), by: 6.8 }),

  back: (c) => {
    const { g, p, M, P } = c;
    // The scabbard rides at the far hip, lacquered dark red with a gold cap.
    const s0 = c.tp(2, 2.4), s1 = c.tp(-11.5, -2.6);
    g.limb(s0[0], s0[1], s1[0], s1[1], 1.3, 1.1, M.saya);
    g.blob(s1[0], s1[1], 1.5, 1.5, M.gold);
    // Stub of a tail, and the back hem of the haori.
    const t = c.tp(-6.4, 0.4); g.blob(t[0], t[1], 2.4, 2.2, M.fur);
    g.bias = -0.15;
    const a = c.tp(-3.8, 2), ex = P[0] - 6.2 - p.cloth * 2.2, ey = -7.6 - Math.max(0, p.cloth);
    g.limb(a[0], a[1], ex, ey, 3.2, 2.8, M.robe, 0.8);
    g.bias = 0;
  },

  leg: (c, side) => {
    // bare bear paws in straw sandals
    leg(c, side);
    const a = side ? c.FB : c.FA;
    c.g.px(a[0] + 1.6, a[1] - 0.6, { mat: c.M.dark }); c.g.px(a[0] + 2.4, a[1] + 0.2, { mat: c.M.dark }); c.g.px(a[0] + 0.8, a[1] + 0.2, { mat: c.M.dark });
    return true;
  },

  torso: (c) => {
    const { g, p, M, P, B } = c;
    // Kimono front: a dark under-robe in the V of the collar, white trim along both edges.
    panel(c, M.dark, true, 4.4, -0.8, -0.56, 0.5, 4.6);
    const v = c.tp(1.7, 4.4), l = c.tp(-2.6, B.torso + 0.8), r = c.tp(5.2, B.torso + 0.4);
    g.line(v[0], v[1], l[0], l[1], { mat: M.white, own: true }, 2);
    g.line(v[0], v[1], r[0], r[1], { mat: M.white, own: true });
    // Obi with a gold knot and its cord ends.
    g.begin(3.4);
    band(c, 2.8, M.obi, 1.9, 0.3);
    const k = c.tp(1.8, 2.7); g.rect(k[0] - 1, k[1] - 1, 3, 2, { mat: M.gold }); g.px(k[0] + 2, k[1] + 1, { mat: M.gold }); g.px(k[0] - 1, k[1] + 2, { mat: M.gold });
    // Front hems of the haori over the hakama.
    g.begin(3.5);
    const a = c.tp(-3.6, 1.2), b = c.tp(3.8, 1);
    g.limb(a[0], a[1], P[0] - 4.2 - p.cloth * 1.4, -8.2, 2.8, 2.4, M.robe, 0.8);
    g.limb(b[0], b[1], P[0] + 4.6 - p.cloth * 0.8, -8.6, 2.5, 2.1, M.robe, 0.8);
    g.px(P[0] - 4.2 - p.cloth * 1.4, -6, { mat: M.white }); g.px(P[0] - 3.2 - p.cloth * 1.4, -6, { mat: M.white }); g.px(P[0] + 4.6 - p.cloth * 0.8, -6.6, { mat: M.white });
  },

  sleeve: (c, side) => {
    // wide kimono sleeve: the cloth hangs under the forearm, white at the cuff
    const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA;
    g.blob(e[0] + (h[0] - e[0]) * 0.45, e[1] + (h[1] - e[1]) * 0.45 + 1.4, 3.3, 3.3, M.robe);
    g.blob(e[0] + (h[0] - e[0]) * 0.78, e[1] + (h[1] - e[1]) * 0.78 + 0.8, 2.9, 2.9, M.white);
  },

  head: (c) => {
    const { g, p, M, H, hp, B } = c, tilt = p.tilt;
    g.begin(4.5);
    const fe = hp(6.4, -5.8); g.blob(fe[0], fe[1], 2.8, 2.8, M.fur);
    g.begin(5);
    g.blob(H[0], H[1], B.hrx, B.hry, M.fur, tilt);
    const ne = hp(-6.8, -5.2); g.blob(ne[0], ne[1], 3.1, 3.1, M.fur); g.blob(ne[0] + 0.3, ne[1] + 0.4, 1.5, 1.5, M.tan);
    // Broad pale muzzle, a big wet nose.
    g.begin(5.25);
    const mz = hp(5.4, 3.2); g.blob(mz[0], mz[1], 4.9, 3.5, M.tan, tilt);
    g.begin(5.5);
    const no = hp(8.2, 1.4); g.blob(no[0], no[1], 1.9, 1.5, M.dark); g.px(no[0] - 1, no[1] - 1, { em: "#8a80a0" });
    const m = hp(7.8, 3.6); g.px(m[0], m[1], { em: "#3a2028" }); g.px(m[0] - 1, m[1] + 1, { em: "#3a2028" }); g.px(m[0] + 1, m[1] + 1, { em: "#3a2028" });
    if (p.mo > 0.4) { g.px(m[0], m[1] + 2, { em: "#7a1e2c" }); g.px(m[0] - 1, m[1] + 2, { em: "#ffffff" }); g.px(m[0] + 1, m[1] + 2, { em: "#7a1e2c" }); }
    // Small steady eyes under a heavy brow; an old scar through the near one.
    eye(c, hp(-1.6, -1.6), 2, 3, "#2a1810", { white: "#f6ecd8" });
    eye(c, hp(4.6, -1.6), 2, 3, "#2a1810", { white: "#f6ecd8" });
    for (let k = 0; k < 6; k++) { const q = hp(-3 + k * 0.5, -3.6 + k * 1.3); if (k !== 2 && k !== 3) g.px(q[0], q[1], { em: "#d98a7a" }); }
    // The kasa: a straw cone, woven rings, the chin cord.
    g.begin(6.2);
    const a = hp(-14, -3.2), b = hp(14.6, -3.2), top = hp(0.4, -13.6);
    tri(c, a, b, top, M.straw, 2.4);
    for (const r of [0.34, 0.66]) g.line(a[0] + (top[0] - a[0]) * r, a[1] + (top[1] - a[1]) * r, b[0] + (top[0] - b[0]) * r, b[1] + (top[1] - b[1]) * r, { tone: -0.17, own: true });
    for (let k = -12; k <= 13; k += 1) { const q = hp(k, -3.2); g.px(q[0], q[1], { tone: -0.26, own: true }); }
    for (let k = 0; k < 5; k++) { const q = hp(k * 4 - 9 + (k % 2), -4.6 - (k % 2) * 3); g.px(q[0], q[1], { tone: 0.14, own: true }); }
    g.px(top[0], top[1] + 1, { mat: M.dark });
    const c0 = hp(-6.4, -2.4), c1 = hp(-4.4, 5.6); g.line(c0[0], c0[1], c1[0], c1[1], { mat: M.white });
  },

  nearHand: (c) => {
    const { g, p, M, HA } = c, [d, n] = dir(c);
    // wrapped grip, round gold guard, a long blade with a slight curve
    const g0 = at(HA, d, -3.2), g1 = at(HA, d, 2.4);
    g.limb(g0[0], g0[1], g1[0], g1[1], 1.2, 1.2, M.dark);
    for (const k of [-2.4, -0.8, 0.8]) { const q = at(HA, d, k); g.px(q[0], q[1], { mat: M.white }); }
    g.begin(6.2);
    const gd = at(HA, d, 3.2); g.blob(gd[0], gd[1], 1.1, 2.5, M.gold, p.wa);
    const b0 = at(HA, d, 3.8), b1 = at(HA, d, 12, n, 0.7), b2 = at(HA, d, 20, n, 2.2);
    g.limb(b0[0], b0[1], b1[0], b1[1], 1.1, 1, M.steel); g.limb(b1[0], b1[1], b2[0], b2[1], 1, 0.35, M.steel);
    for (let k = 5; k < 19; k++) { const q = at(HA, d, k, n, -0.7 + k * k * 0.006); g.px(q[0], q[1], { tone: -0.2 }); }
    g.begin(6.5);
    hand(c, 0, 2.5);
    if (p.fl > 0) { const q = at(HA, d, 4 + p.fl * 15, n, 0.5 + p.fl * 1.4); spark(c, Math.round(q[0]), Math.round(q[1]), 2, "#ffffff", "#bcd8ff"); }
    return true;
  },

  front: (c) => {
    // the cut: a pale crescent that rises from the hip to above the head
    const { p, SA } = c;
    if (p.e > 0) crescent(c, SA[0] + 2, SA[1] + 1, 24, 1.22, p.e2, 5.5, ["#ffffff", "#d8eaff", "#8ab8ff"], p.e);
  },

  // Iaido: sinks low with the paw on the hilt, then one rising cut out of the scabbard, a flick, and back.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { py: 1.8, lean: 0.16, ax: 10.4, ay: 7, wa: 2.78, bx: -1.6, by: 8, eye: 1, fx: -3.8, gx: 4.4, hx: 0.6, tail: 0.5 },
      { py: 2.8, lean: 0.24, ax: 10.8, ay: 7.2, wa: 2.78, bx: -1.6, by: 8, eye: 1, fx: -4.2, gx: 4.8, hx: 1, hy: 0.6, fl: 0.02 },
      { py: 1, lean: 0.3, px: 2.2, ax: 11.6, ay: 0.4, wa: 0.16, bx: -4, by: 6, eye: 1, mo: 1, fx: -5, gx: 6.4, e: 1, e2: 0.1, cloth: -1.2, hx: 1.2 },
      { py: 0.6, lean: 0.24, px: 2.6, ax: 10, ay: -5.4, wa: -0.78, bx: -4.6, by: 6, eye: 1, mo: 1, fx: -5, gx: 6.4, e: 0.75, e2: -0.84, cloth: -1.6, hx: 1 },
      { py: 0.6, lean: 0.2, px: 2.6, ax: 9.6, ay: -5.8, wa: -0.82, bx: -4.6, by: 6.4, eye: 1, fx: -5, gx: 6.4, e: 0.3, e2: -0.84, cloth: -0.6 },
      { py: 0.8, lean: 0.1, px: 1.6, ax: 8, ay: 4.6, wa: 0.96, bx: -2, by: 8, eye: 1, fx: -4.4, gx: 5.4, cloth: 0.8 },
      { py: 0.4, lean: 0.04, px: 0.8, ax: 6.6, ay: 7.4, wa: 0.84, bx: -0.4, by: 9, fx: -3.4, gx: 4.2 },
      { ax: 5.8, ay: 8.2, wa: 0.76, blink: 1 },
    ][i] as HPose),
  },
  // Lifts the blade to the light; a glint runs from guard to tip.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.sin(k * Math.PI); return { ax: 5.6 + s, ay: 8.4 - 3.4 * s, wa: 0.74 - 0.9 * s, fl: k > 0.2 && k < 0.95 ? (k - 0.2) / 0.75 : 0, tilt: -0.06 * s, blink: i === 8 ? 1 : 0, t: i }; },
  },
};
