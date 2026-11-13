// Alley Cat, the gunslinger: ginger tabby in a long duster and a wide-brimmed hat, revolver in the paw.
import { type Hero, type Ctx, type HPose, type Pt, tones, chain, eye, glow, spark, hand, alpha, TAU } from "./hero";

// Where the revolver sits: along angle wa through a point just above the paw.
function gun(c: Ctx) {
  const { p, HA } = c, d: Pt = [Math.cos(p.wa), Math.sin(p.wa)], n: Pt = [d[1], -d[0]];
  const o: Pt = [HA[0] + n[0] * 1.6, HA[1] + n[1] * 1.6];
  return { d, n, o, muzzle: [o[0] + d[0] * 9.4, o[1] + d[1] * 9.4] as Pt };
}

export const CAT: Hero = {
  build: { leg: 12, torso: 10.4, hip: 5.4, chest: 6, arm: 11, armR: 2.2, legR: 2.4, hrx: 8.5, hry: 7.4, neck: 5.2, shW: 4.9, hipW: 2.3 },
  aura: ["#ffffff", "#e0c8ff", "#9a6aff"],
  rim: "#7aa2ff",
  mats: (g) => {
    const fur = g.mat(tones("#ee9a3a", "#3a1430", "#fff0c0", 0.8, 0.55)), coat = g.mat(tones("#6b4a38", "#170f2a", "#f0c8a0", 0.82, 0.42)), boot = g.mat(tones("#93582f", "#22122a", "#ffd9a0", 0.8, 0.45), 1);
    return {
      fur, hand: fur, top: g.mat(tones("#eadfc8", "#3a3058", "#ffffff", 0.75, 0.5)), coat, arm: coat, leg: g.mat(tones("#3d4674", "#12102a", "#b8c8ff", 0.8, 0.4)), shin: boot, shoe: boot, sole: g.mat(tones("#2a1c1c")),
      cream: g.mat(tones("#fff0d2", "#5a3a4a")), stripe: g.mat(tones("#bd641c", "#3a1430")), pink: g.mat(tones("#f08aa0")),
      hat: g.mat(tones("#4a3528", "#120c22", "#e2b98e", 0.8, 0.42)), red: g.mat(tones("#d0343c", "#3a0a2a")),
      belt: g.mat(tones("#33241e"), 1), gold: g.mat(tones("#f0bc3c", "#5a2a14"), 3), steel: g.mat(tones("#9aa0b6", "#1a1c34", "#ffffff"), 4), wood: g.mat(tones("#7a4a28")),
      lining: g.mat(tones("#8e3c36", "#1c1230")),
    };
  },
  stance: { ax: 1.2, ay: 9.6, wa: 0.95 },
  carry: (u) => ({ ax: 5.4 - 1.6 * Math.cos(u * TAU), ay: 5 + 0.5 * Math.sin(u * 2 * TAU), wa: -0.95 + 0.12 * Math.sin(u * TAU) }),

  back: (c) => {
    const { g, p, M, P } = c;
    // Tail: ringed, the tip dipped in cream, always a beat behind the body.
    const t0 = c.tp(-4.6, 0.4);
    chain(c, t0[0], t0[1], Math.PI * 1.02, 8, 2.2, 1.8, 1.15, (i) => (i >= 7 ? M.cream : i % 2 ? M.stripe : M.fur), (a) => 0.3 + 0.24 * Math.sin(p.tail * 1.1 + a * 3.2) + a * 0.12);
    // The skirt of the duster hangs behind the legs, split in two tails; the red lining shows where they part.
    const fly = p.cloth;
    for (const k of [0, 1, 2]) {
      const a = c.tp([-3.4, -0.6, 4.2][k], 1.4), ex = P[0] + [-5.6, -2, 5.4][k] - fly * [3, 2.4, 1.2][k], ey = [-5.4, -4.8, -7.2][k] - Math.max(0, fly) * [1.6, 1, 0.4][k];
      g.begin(0.7 + k * 0.1); g.bias = -0.16;
      g.limb(a[0], a[1], ex, ey, k === 2 ? 1.9 : 3, k === 2 ? 1.5 : 2.5, k === 1 ? M.lining : M.coat, 0.8);
      g.bias = 0;
    }
  },

  torso: (c) => {
    const { g, p, M, N, B } = c;
    // The open duster frames a pale shirt: coat on both flanks, a lit edge where it folds back.
    for (let b = 0; b <= B.torso + 2; b += 0.5) for (let a = -8; a <= 8; a += 0.5) {
      const e0 = -2.3 + b * 0.05, e1 = 4.5 - b * 0.04, q = c.tp(a, b);
      if (a < e0 || a > e1) g.px(q[0], q[1], { mat: M.coat, own: true });
    }
    for (let b = 2.4; b <= B.torso - 0.6; b += 0.5) { const q = c.tp(-2.6 + b * 0.05, b), r = c.tp(-1.6 + b * 0.05, b); g.px(q[0], q[1], { tone: 0.18, own: true }); g.px(r[0], r[1], { tone: -0.2, own: true }); }
    for (const b of [4.2, 6.4, 8.4]) { const q = c.tp(1.3, b); g.px(q[0], q[1], { tone: -0.34, own: true }); }
    // Gun belt slung low across the hips: cartridges in their loops, a gold buckle.
    g.begin(3.4);
    const b0 = c.tp(-B.hip + 0.2, 2.2), b1 = c.tp(B.hip - 0.4, 0.8);
    g.limb(b0[0], b0[1], b1[0], b1[1], 1.2, 1.2, M.belt, 0.5);
    for (let k = 0; k < 4; k++) { const q = c.tp(-2.6 + k * 1.2 + (k > 1 ? 1.8 : 0), 1.9 - k * 0.24); g.px(q[0], q[1], { mat: M.gold }); }
    const bk = c.tp(1.2, 1.5); g.rect(bk[0] - 1, bk[1] - 1, 3, 3, { mat: M.gold }); g.px(bk[0], bk[1], { tone: -0.34 });
    // Popped collar, and a red neckerchief with its knot flying behind.
    g.begin(3.8);
    g.limb(N[0] - 4.4, N[1] + 2.8, N[0] - 5, N[1] - 0.8, 1.7, 1.1, M.coat);
    g.limb(N[0] + 4.6, N[1] + 2.8, N[0] + 5, N[1] + 0.2, 1.4, 1, M.coat);
    g.begin(4.1);
    g.blob(N[0] + 0.8, N[1] + 1.8, 4.8, 2.3, M.red);
    g.limb(N[0] + 1.6, N[1] + 3, N[0] + 2.4, N[1] + 6, 1.6, 0.7, M.red);
    g.limb(N[0] - 3.4, N[1] + 1.2, N[0] - 6.8 - p.cloth * 1.4, N[1] + 1.8 - p.cloth * 0.9, 1.1, 0.7, M.red);
  },

  head: (c) => {
    const { g, p, M, H, hp, B } = c, tilt = p.tilt;
    const tri = (a: Pt, b: Pt, d: Pt, mat: number, bevel = 1.2) => g.slab([a, b, d], mat, bevel);
    // Far ear behind the skull.
    g.begin(4.5);
    tri(hp(4.4, -5), hp(9, -4.4), hp(9.4 + p.ear, -12.4), M.fur);
    tri(hp(6, -5.4), hp(8.3, -5.2), hp(8.7 + p.ear, -10.2), M.pink, 0.6);
    g.begin(5);
    g.blob(H[0], H[1], B.hrx, B.hry, M.fur, tilt);
    // Cheek ruffs.
    tri(hp(-8.8, 0.4), hp(-6, 5.4), hp(-11, 4.4), M.fur, 0.9); tri(hp(-7.6, 3), hp(-4.4, 6.4), hp(-9.2, 7.2), M.fur, 0.9);
    tri(hp(8, 0.8), hp(10.4, 4.2), hp(6.4, 5.4), M.fur, 0.9);
    // Tabby marks on the near cheek and brow.
    for (const [x0, y0, x1, y1] of [[-8.2, 0.6, -5.6, 0.2], [-8.4, 2.6, -6, 2.4], [-1, -4.4, -0.4, -3.6], [1.6, -4.6, 1.8, -3.8], [4.2, -4.4, 3.8, -3.6]]) {
      const a = hp(x0, y0), b = hp(x1, y1); g.line(a[0], a[1], b[0], b[1], { mat: M.stripe });
    }
    // Pale muzzle and chin.
    g.begin(5.25);
    const mz = hp(4.7, 3.4); g.blob(mz[0], mz[1], 4.6, 3, M.cream, tilt);
    // Eyes: lime, slit pupils, heavy sly lids.
    eye(c, hp(-1.6, -2.7), 3, 3, "#9ad22e", { white: "#e6f48e", slit: true });
    eye(c, hp(5.4, -2.7), 3, 3, "#9ad22e", { white: "#e6f48e", slit: true });
    // Nose, the split lip, a fang when the mouth is open, whiskers.
    const n = hp(6.4, 1.5); g.px(n[0], n[1], { em: "#f07a96" }); g.px(n[0] + 1, n[1], { em: "#d85a7a" });
    const m = hp(6.8, 2.9); g.px(m[0], m[1], { em: "#5a2a2a" });
    if (p.mo > 0.4) { for (let k = -1; k <= 2; k++) g.px(m[0] + k, m[1] + 1.2, { em: "#7a1e2c" }); g.px(m[0] - 1, m[1] + 1.2, { em: "#ffffff" }); g.px(m[0] + 1, m[1] + 2.2, { em: "#c84a5a" }); }
    else { g.px(m[0] - 1, m[1] + 1, { em: "#5a2a2a" }); g.px(m[0] + 1, m[1] + 1, { em: "#5a2a2a" }); g.px(m[0] - 2, m[1] + 0.2, { tone: -0.2 }); g.px(m[0] + 2, m[1] + 0.2, { tone: -0.2 }); }
    for (const [x0, y0, x1, y1] of [[9.8, 2.6, 11.8, 2], [9.8, 4.2, 11.8, 4.6]]) {
      const a = hp(x0, y0), b = hp(x1, y1); g.line(a[0], a[1], b[0], b[1], { air: true, em: "#ffffff50" });
    }
    // The hat: wide brim, pinched crown, red band; the near ear pokes up through the brim.
    g.begin(6);
    const br = hp(0.8, -5.7); g.blob(br[0], br[1], 12, 2.3, M.hat, tilt, 0.8);
    for (let k = -9; k <= 11; k++) { const q = hp(0.8 + k, -4.4 - (Math.abs(k) > 8 ? 0.6 : 0)); g.px(q[0], q[1], { tone: -0.16 }); }
    g.begin(6.4);
    const cr = hp(0.4, -9.6); g.blob(cr[0], cr[1], 6.2, 4.5, M.hat, tilt);
    for (let k = -1; k <= 2; k++) { const q = hp(0.4 + k, -13); g.px(q[0], q[1], { tone: -0.22 }); }
    const b0 = hp(-5.4, -7), b1 = hp(6.4, -7); g.line(b0[0], b0[1], b1[0], b1[1], { mat: M.red }, 2);
    const bg = hp(3.4, -7); g.px(bg[0], bg[1], { mat: M.gold });
    g.begin(6.7);
    tri(hp(-10.2, -5), hp(-5.6, -5.8), hp(-10.4 - p.ear, -13.2), M.fur);
    tri(hp(-9, -6), hp(-6.8, -6.4), hp(-9.6 - p.ear, -11), M.pink, 0.6);
  },

  sleeve: (c, side) => {
    // a turned-back cuff in the red of the lining
    const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA, k = 0.7;
    g.blob(e[0] + (h[0] - e[0]) * k, e[1] + (h[1] - e[1]) * k, 2.5, 2.5, M.lining);
  },

  nearHand: (c) => {
    const { g, p, M, HA } = c, { d, n, o, muzzle } = gun(c);
    // grip, frame, cylinder, long barrel
    g.limb(HA[0] + n[0] * 0.4, HA[1] + n[1] * 0.4, HA[0] - n[0] * 2.8 - d[0] * 1.4, HA[1] - n[1] * 2.8 - d[1] * 1.4, 1.3, 1.45, M.wood);
    g.begin(6.2);
    g.limb(o[0] - d[0] * 1.6, o[1] - d[1] * 1.6, o[0] + d[0] * 8.6, o[1] + d[1] * 8.6, 1.2, 1.05, M.steel);
    g.blob(o[0] + d[0] * 1.6, o[1] + d[1] * 1.6, 2.5, 2.2, M.steel, p.wa);
    g.px(o[0] + d[0] * 1.6, o[1] + d[1] * 1.6, { tone: -0.3 }); g.px(o[0] + d[0] * 0.6 - n[0], o[1] + d[1] * 0.6 - n[1], { tone: -0.22 });
    g.px(o[0] - d[0] * 2.2 + n[0] * 1.5, o[1] - d[1] * 2.2 + n[1] * 1.5, { mat: M.steel, make: true });   // hammer
    g.px(o[0] + d[0] * 8 + n[0] * 1.6, o[1] + d[1] * 8 + n[1] * 1.6, { mat: M.steel, make: true });       // sight
    g.begin(6.5);
    hand(c, 0, 2.1);
    if (p.fl > 0) {
      // muzzle flash: a volt-white star with a tongue down the line of fire, and its light on the cat
      const r = Math.round(2 + p.fl * 2.2);
      glow(c, muzzle[0] + d[0] * 2, muzzle[1] + d[1] * 2, r + 3, "#b48cff", 0.9 * p.fl, 8);
      for (let k = 0; k < 5 + r * 2; k++) for (const w of [-1, 0, 1]) if (Math.abs(w) * 3 < 5 + r * 2 - k) g.px(muzzle[0] + d[0] * k + n[0] * w, muzzle[1] + d[1] * k + n[1] * w, { make: true, em: k < 3 + r ? "#ffffff" : "#d8c2ff" });
      spark(c, Math.round(muzzle[0] + d[0] * 2), Math.round(muzzle[1] + d[1] * 2), r, "#ffffff", "#c9a4ff");
    }
    if (p.e > 0) for (let k = 0; k < 7; k++) {
      // gun smoke curling up from the barrel
      const h = p.e * (4 + k * 2.2), x = muzzle[0] + Math.sin(k * 1.3 + p.e * 4) * (1 + k * 0.35), y = muzzle[1] - h;
      g.px(x, y, { air: true, em: alpha("#d8d2e8", 0.5 - k * 0.05) }); if (k % 2) g.px(x + 1, y, { air: true, em: alpha("#d8d2e8", 0.3) });
    }
    return true;
  },

  // Fans the hammer: three shots in a breath, the off paw slapping across, then a curl of smoke.
  attack: {
    n: 8,
    at: (i): HPose => {
      const shot = i === 1 || i === 3 || i === 5, big = i === 5;
      const base: HPose = { ax: 10, ay: 2.6, wa: -0.04, bx: 1.4, by: 4.6, bb: 1, lean: 0.07, eye: 1, hx: 0.5, gx: 4, fx: -3.2, t: i };
      if (shot) return { ...base, fl: big ? 1.25 : 1, wa: big ? -0.62 : -0.4, ax: big ? 8.4 : 9.2, ay: big ? 1.2 : 1.9, bx: 2.6, by: 3.2, lean: big ? -0.1 : -0.03, hx: big ? -0.6 : 0, tail: 1.5, cloth: -0.6, ear: -0.5 };
      if (i === 6) return { ...base, wa: -0.9, ax: 8, ay: 0.4, bx: -1, by: 8.6, lean: 0, e: 0.45, eye: 0, tail: 0.5 };
      if (i === 7) return { ...base, wa: -1.2, ax: 7, ay: -0.6, bx: -0.5, by: 9.6, lean: 0, e: 1, eye: 3, hx: 0, tail: -0.5 };
      return { ...base, fl: i > 0 ? 0.22 : 0, wa: i > 0 ? -0.16 : -0.04, ax: i > 0 ? 9.6 : 10, bx: 0.6, by: 5.4 };
    },
  },
  // Spins the revolver round a claw and drops it back level, one eye closed.
  idle2: {
    n: 9,
    at: (i): HPose => {
      const k = i / 8, spin = i > 0 && i < 8 ? -k * TAU * 2 : 0;
      return { ax: 6.5, ay: 6 - Math.sin(k * Math.PI) * 1.6, wa: (i === 0 || i === 8 ? 0.95 : 0.34) + spin, tail: 2 * Math.sin(k * TAU), ear: i === 4 ? 1 : 0, blink: i >= 6 ? 1 : 0, eye: 3, hx: 0.4, tilt: -0.08 * Math.sin(k * Math.PI), t: i };
    },
  },
};
