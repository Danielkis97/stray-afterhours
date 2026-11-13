// Good Boy, the pack leader: a tan dog in a varsity jacket and a backwards cap, tongue out, a nail-studded bat over
// the shoulder.
import { type Hero, type Ctx, type HPose, type Pt, tones, chain, eye, spark, hand, tri, panel, seam, crescent, TAU } from "./hero";

const WOOD: [string, string, string] = ["#ffffff", "#f0d8a8", "#c8945a"];

export const DOG: Hero = {
  build: { leg: 12, torso: 10.4, hip: 5.3, chest: 6.1, arm: 11, armR: 2.3, legR: 2.4, hrx: 8.4, hry: 7.4, neck: 5.2, shW: 5, hipW: 2.3 },
  aura: WOOD,
  rim: "#7ab0ff",
  mats: (g) => {
    const fur = g.mat(tones("#d89c5a", "#3a1838", "#fff0c8", 0.8, 0.5)), blue = g.mat(tones("#3760c4", "#0e0c36", "#b8d0ff", 0.8, 0.45)), white = g.mat(tones("#f2eada", "#4a4470", "#ffffff", 0.7, 0.5));
    return {
      fur, hand: fur, top: blue, blue, arm: white, white, hips: g.mat(tones("#3a4470", "#0e0c26", "#a8b8f0", 0.8, 0.4)), leg: g.mat(tones("#3a4470", "#0e0c26", "#a8b8f0", 0.8, 0.4)),
      shoe: g.mat(tones("#f4f0e8", "#4a4468", "#ffffff", 0.7, 0.5), 1), sole: g.mat(tones("#d8443a")),
      cream: g.mat(tones("#fff2d8", "#6a4a5a")), ear: g.mat(tones("#9a6236", "#2a1230", "#f0c090", 0.8, 0.4)), dark: g.mat(tones("#1e1a26")), red: g.mat(tones("#d8383e", "#3a0a2a")),
      pink: g.mat(tones("#f58aa2", "#7a2a5a")), steel: g.mat(tones("#c8d0e4", "#20203c", "#ffffff", 0.8, 0.7), 5), wood: g.mat(tones("#c08a4e", "#3a1c20", "#ffe2a8", 0.8, 0.5), 1),
    };
  },
  stance: { ax: 5, ay: 3.4, wa: -2.2, bx: 0.4, by: 9.2 },
  carry: (u) => ({ ax: 5 - 0.8 * Math.cos(u * TAU), ay: 3.2 + 0.5 * Math.sin(u * 2 * TAU), wa: -2.25 + 0.08 * Math.sin(u * 2 * TAU) }),

  back: (c) => {
    const { p, M } = c, t0 = c.tp(-4.8, 1);
    // A curled tail that never stops wagging.
    chain(c, t0[0], t0[1], Math.PI * 1.2 + p.tail * 0.22, 6, 2.2, 2, 1.4, (i) => (i >= 5 ? M.cream : M.fur), () => 0.5 + p.tail * 0.1);
  },

  torso: (c) => {
    const { g, M, B } = c;
    // Varsity jacket: white snap placket, a big letter on the chest, striped rib at hem and collar.
    panel(c, M.white, true, 0.8, 2.2, 0, 0, 0.6);
    for (const b of [3.4, 5.6, 7.8]) { const q = c.tp(1.5, b); g.px(q[0], q[1], { tone: -0.3, own: true }); }
    const L = c.tp(-2.8, 8.4);
    for (const [x, y] of [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [2, 2]]) g.px(L[0] + x - 1, L[1] + y, { em: "#fbf4e2", own: true });
    for (let a = -6; a <= 6; a += 0.5) { const q = c.tp(a, 2.6), r = c.tp(a, 1.6); g.px(q[0], q[1], { mat: M.white, own: true }); g.px(r[0], r[1], { tone: -0.12, own: true }); }
    seam(c, -3.6, 0, 3, B.torso - 2, -0.1); seam(c, 4.6, 0, 3, B.torso - 2, -0.1);
  },

  sleeve: (c, side) => {
    // blue ribbed cuff
    const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA;
    g.blob(e[0] + (h[0] - e[0]) * 0.76, e[1] + (h[1] - e[1]) * 0.76, 2.5, 2.5, M.blue);
    const s = side ? c.SB : c.SA; g.px(s[0] + 0.5, s[1] + 1.6, { tone: -0.14 }); g.px(s[0] - 0.5, s[1] + 1.6, { tone: -0.14 });
  },

  head: (c) => {
    const { g, p, M, H, N, hp, B } = c, tilt = p.tilt;
    // Spiked red collar.
    g.begin(4.2);
    g.blob(N[0] + 0.6, N[1] + 1.2, 5.4, 2.1, M.red);
    for (let k = 0; k < 4; k++) { const x = N[0] - 3 + k * 2.4, y = N[1] + 2.4 + (k === 1 || k === 2 ? 0.6 : 0); g.px(x, y, { mat: M.steel }); g.px(x, y + 1, { mat: M.steel, make: true }); }
    // Far ear, half pricked.
    g.begin(4.5);
    tri(c, hp(3.6, -5.4), hp(8, -4.4), hp(8.4 + p.ear, -9.6 - p.ear), M.ear, 1);
    g.begin(5);
    g.blob(H[0], H[1], B.hrx, B.hry, M.fur, tilt);
    // Long pale snout, a black nose, the tongue hanging out the side.
    g.begin(5.25);
    const mz = hp(6.6, 2.8), ch = hp(5.6, 4.6);
    g.blob(mz[0], mz[1], 5, 3.1, M.cream, tilt); g.blob(ch[0], ch[1], 3.6, 2, M.cream, tilt);
    for (const [x, y] of [[1.6, -5], [3, -3.4], [-0.6, -3.6]]) { const q = hp(x, y); g.px(q[0], q[1], { mat: M.cream }); }
    g.begin(5.5);
    const no = hp(10.8, 1.2); g.blob(no[0], no[1], 1.7, 1.5, M.dark); g.px(no[0] - 1, no[1] - 1, { em: "#8a84a8" });
    const m0 = hp(4.4, 4.4), m1 = hp(9.8, 3.6);
    g.line(m0[0], m0[1], m1[0], m1[1], { em: "#4a2030" });
    if (p.mo > 0.3 || p.eye === 3 || p.t % 4 < 2) { const tg = hp(7.2, 5.6 + (p.mo > 0.3 ? 1 : 0)); g.blob(tg[0], tg[1], 1.5, 2 + (p.mo > 0.3 ? 0.8 : 0), M.pink); g.px(tg[0], tg[1], { tone: -0.2 }); }
    // Big honest eyes with a pale brow dot over each.
    eye(c, hp(-1.4, -2.2), 3, 3, "#6a3a1c", { white: "#fffaf0" });
    eye(c, hp(4, -2.4), 2, 3, "#6a3a1c", { white: "#fffaf0" });
    // Near ear flops; it lifts when he runs or perks up.
    g.begin(5.6);
    const e0 = hp(-6, -4.4), e1 = hp(-9.6 - Math.max(0, -p.ear) * 2.4, 2.6 - Math.abs(p.ear) * 3.4);
    g.limb(e0[0], e0[1], e1[0], e1[1], 2.7, 2, M.ear);
    // Cap on backwards: the peak sticks out behind, the strap gap shows a patch of fur at the brow.
    g.begin(6);
    const cp = hp(-0.6, -5.2); g.blob(cp[0], cp[1], 8.3, 3.9, M.blue, tilt);
    for (let a = 0; a <= 1; a += 0.1) { const q = hp(1 + a * 4, -4.6 + Math.sin(a * Math.PI) * -1.4); g.px(q[0], q[1], { mat: M.fur, own: true }); g.px(q[0], q[1] + 1, { mat: M.fur, own: true }); }
    const bt = hp(-0.6, -9); g.px(bt[0], bt[1], { mat: M.white, make: true });
    // panel seams of the cap
    for (const k of [-4, -0.6, 3]) for (let j = 0; j < 3; j++) { const q = hp(k + (k < 0 ? -j * 0.4 : j * 0.4), -8 + j * 1.2); g.px(q[0], q[1], { tone: -0.14, own: true }); }
    g.begin(6.2);
    g.slab([hp(-7.6, -5.6), hp(-13.6, -4.2), hp(-13.2, -2.8), hp(-7.6, -3.4)], M.white, 0.9);
  },

  nearHand: (c) => {
    const { g, p, M, HA } = c, d: Pt = [Math.cos(p.wa), Math.sin(p.wa)], n: Pt = [d[1], -d[0]], P = (k: number, j = 0): Pt => [HA[0] + d[0] * k + n[0] * j, HA[1] + d[1] * k + n[1] * j];
    // knob, taped handle, a barrel that fattens to the end, four nails through it
    const k0 = P(-2.6), h1 = P(4), b1 = P(14.5);
    g.blob(k0[0], k0[1], 1.5, 1.5, M.wood);
    g.limb(k0[0], k0[1], h1[0], h1[1], 1, 1.2, M.dark);
    g.begin(6.2);
    g.limb(h1[0], h1[1], b1[0], b1[1], 1.3, 2.5, M.wood);
    for (const [k, j] of [[9, 2.6], [12, -2.9], [13.4, 2.9], [10.6, -2.5]]) { const a = P(k, j * 0.5), b = P(k, j * 1.25); g.line(a[0], a[1], b[0], b[1], { mat: M.steel, make: true }); }
    for (const k of [7, 10, 13]) { const q = P(k, 0.6); g.px(q[0], q[1], { tone: -0.14 }); }
    g.begin(6.5);
    hand(c, 0, 2.3);
    if (p.fl > 0) { const q = P(13, 0); spark(c, Math.round(q[0] + 3), Math.round(q[1]), 4, "#ffffff", "#ffe08a"); }
    return true;
  },

  front: (c) => {
    // the swing: a broad pale arc from over the shoulder down to the ground in front
    const { p, SA } = c;
    if (p.e > 0) crescent(c, SA[0] + 2, SA[1] + 2, 23, p.e2, 1.15, 6.5, WOOD, p.e);
  },

  // A home-run swing: the bat goes back over the shoulder, the hips turn, and it comes through flat and hard.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { ax: 1, ay: 0.4, wa: -2.6, bx: -6, by: 2, lean: -0.14, px: -1, fx: -3.6, gx: 3.4, gy: 0.8, eye: 1, ear: 0.6, tail: -1 },
      { ax: -1, ay: -1, wa: -2.9, bx: -7.4, by: 1, lean: -0.22, px: -1.6, py: 0.8, fx: -4, gx: 3, gy: 1.6, eye: 1, ear: 1, tail: -2, hx: -0.6 },
      { ax: 6, ay: -3, wa: -1.3, bx: -3, by: 5, lean: 0.06, px: 0.6, py: 1, fx: -4.2, gx: 5, eye: 1, mo: 1, ear: -0.6, e: 0.6, e2: -1.5 },
      { ax: 11.4, ay: 2, wa: 0.2, bx: 2, by: 5.4, lean: 0.28, px: 2.4, py: 1.4, fx: -5, gx: 6.4, eye: 1, mo: 1, ear: -1, e: 1, e2: -1.3, fl: 1, cloth: -1, tail: 2 },
      { ax: 8.6, ay: 7.4, wa: 1.2, bx: 3.4, by: 6.4, lean: 0.3, px: 2.6, py: 1.6, fx: -5, gx: 6.4, eye: 1, mo: 1, ear: -1, e: 0.55, e2: -0.4, tail: 2 },
      { ax: 4.6, ay: 9, wa: 2, bx: 2, by: 8, lean: 0.2, px: 1.8, py: 1, fx: -4.4, gx: 5.4, eye: 3, mo: 1, e: 0.2, e2: 0.4 },
      { ax: 3, ay: 7, wa: -3.4, bx: 0.6, by: 9, lean: 0.08, px: 0.8, eye: 3, mo: 1 },
      { ax: 4.4, ay: 4.4, wa: -2.5, eye: 3 },
    ][i] as HPose),
  },
  // Hears something: both ears up, head cocked, tail going like a metronome.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.sin(k * Math.PI); return { tilt: -0.2 * s, hx: -0.6 * s, hy: -0.6 * s, ear: s > 0.4 ? 1 : 0, tail: 3 * Math.sin(k * TAU * 3), eye: 3, mo: s > 0.5 ? 1 : 0, t: i }; },
  },
};
