// Alley Shade, the assassin: a person under a deep hood, masked to the eyes, a violet scarf streaming behind, a
// knife in each hand.
import { type Hero, type Ctx, type HPose, type Pt, tones, chain, eye, glow, hand, tri, seam, band, alpha, TAU } from "./hero";

const VIOLET: [string, string, string] = ["#f0e0ff", "#b05aff", "#6a2ab8"];
// A throwing knife from (x, y) along angle a.
function knife(c: Ctx, x: number, y: number, a: number, len = 6.5) {
  const { g, M } = c, d: Pt = [Math.cos(a), Math.sin(a)];
  g.limb(x - d[0] * 1.6, y - d[1] * 1.6, x + d[0] * 1.2, y + d[1] * 1.2, 0.9, 0.9, M.leather);
  g.limb(x + d[0] * 1.6, y + d[1] * 1.6, x + d[0] * len, y + d[1] * len, 1.05, 0.3, M.steel);
  g.px(x + d[0] * 1.4 + d[1], y + d[1] * 1.4 - d[0], { mat: M.steel, make: true }); g.px(x + d[0] * 1.4 - d[1], y + d[1] * 1.4 + d[0], { mat: M.steel, make: true });
}

export const HUMAN: Hero = {
  build: { leg: 12.6, torso: 10.4, hip: 4.9, chest: 5.7, arm: 11.2, armR: 2.1, legR: 2.2, hrx: 7.8, hry: 7.2, neck: 5, shW: 4.8, hipW: 2.1 },
  aura: VIOLET,
  rim: "#b08aff",
  mats: (g) => {
    const cloak = g.mat(tones("#343c66", "#0c0a22", "#a8b8ff", 0.82, 0.42)), tunic = g.mat(tones("#262a44", "#08081a", "#8a94d0", 0.8, 0.4));
    return {
      cloak, top: tunic, arm: cloak, fore: g.mat(tones("#4a3a34", "#120a18", "#d0a888", 0.8, 0.4)), hand: g.mat(tones("#1e1c2a", "#06060c", "#8a88b0", 0.8, 0.5)), leg: tunic,
      shin: g.mat(tones("#4a3a34", "#120a18", "#d0a888", 0.8, 0.4)), shoe: g.mat(tones("#2a2430", "#08060c", "#a098c0", 0.8, 0.45), 1), sole: g.mat(tones("#14121a")),
      skin: g.mat(tones("#eebb92", "#5a2a4a", "#fff0dc", 0.75, 0.5)), scarf: g.mat(tones("#9a44e8", "#2a0a5a", "#f0c8ff", 0.78, 0.55)), mask: g.mat(tones("#2e2844", "#0a081a", "#9a90c8", 0.8, 0.4)),
      leather: g.mat(tones("#5a4030", "#160c16", "#e0b890", 0.8, 0.4), 1), steel: g.mat(tones("#c8d0e4", "#20203c", "#ffffff", 0.8, 0.7), 5), gold: g.mat(tones("#f4c23e", "#5a2a14"), 3), hair: g.mat(tones("#2a1c1c")),
    };
  },
  stance: { ax: 4.6, ay: 8.8, wa: 0.5, bx: -1.4, by: 8.6, wb: 0.7 },
  // runs with both arms swept back
  carry: (u) => ({ ax: -4.6 + 0.6 * Math.cos(u * TAU), ay: 5.4, ab: 1, wa: 2.5, bx: -6 - 0.6 * Math.cos(u * TAU), by: 4.6, bb: 1, wb: 2.6, lean: 0.34, hx: 1.2 }),

  back: (c) => {
    const { g, p, M, P, N } = c;
    // The cloak falls from the shoulders in three ragged tongues.
    g.bias = -0.14;
    for (const k of [0, 1, 2]) {
      const a = c.tp([-4.6, -1.6, 3.6][k], c.B.torso - 2.4), ex = P[0] + [-7.4, -3.4, 5.6][k] - p.cloth * [3.4, 2.8, 1.4][k], ey = [-4.6, -3.2, -6.4][k] - Math.max(0, p.cloth) * [2.4, 1.6, 0.6][k];
      g.begin(0.6 + k * 0.1);
      g.limb(a[0], a[1], ex, ey, 3.4, k === 2 ? 1.6 : 2.4, M.cloak, 0.8);
      tri(c, [ex - 2.2, ey - 0.6], [ex + 2.2, ey - 0.6], [ex - 0.8 - p.cloth, ey + 3.2], M.cloak, 0.8);
    }
    g.bias = 0;
    // Two tails of the scarf, each with a wave running down it.
    g.begin(1);
    for (const k of [0, 1]) chain(c, N[0] - 3.6, N[1] + 0.6 + k * 1.6, Math.PI * (1.04 - k * 0.1) + p.cloth * 0.1, 7 - k, 2.3, 1.5, 0.9, () => M.scarf, (a, i) => 0.3 * Math.sin(p.tail * 1.3 + i * 1.1 + k * 1.7) * (0.5 + a) - p.cloth * 0.03);
  },

  torso: (c) => {
    const { g, M, B } = c;
    // Fitted tunic, a bandolier of knives across it, a belt with pouches.
    seam(c, 1.4, 0, 2.6, B.torso - 1, -0.14);
    g.begin(3.4);
    const b0 = c.tp(-4, B.torso - 1.4), b1 = c.tp(4.6, 3.2);
    g.limb(b0[0], b0[1], b1[0], b1[1], 1.2, 1.2, M.leather, 0.5);
    for (let k = 0; k < 3; k++) { const q: Pt = [b0[0] + (b1[0] - b0[0]) * (0.25 + k * 0.25), b0[1] + (b1[1] - b0[1]) * (0.25 + k * 0.25)]; g.px(q[0], q[1] - 1, { mat: M.steel }); g.px(q[0], q[1], { mat: M.steel }); g.px(q[0] + 1, q[1] + 1, { tone: -0.2 }); }
    band(c, 2.2, M.leather, 1.3, 0.2);
    const bk = c.tp(1.2, 2.2); g.rect(bk[0] - 1, bk[1] - 1, 2, 2, { mat: M.gold });
    const po = c.tp(-3.4, 1.2); g.blob(po[0], po[1], 1.6, 1.7, M.leather);
  },

  sleeve: (c, side) => {
    // leather bracers buckled over the forearm
    const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA;
    g.px(e[0] + (h[0] - e[0]) * 0.35, e[1] + (h[1] - e[1]) * 0.35, { mat: M.gold });
    g.px(e[0] + (h[0] - e[0]) * 0.7, e[1] + (h[1] - e[1]) * 0.7, { tone: -0.2 });
  },

  head: (c) => {
    const { g, p, M, N, hp, B } = c, tilt = p.tilt;
    // Scarf wound thick round the neck.
    g.begin(4.2);
    g.blob(N[0] + 0.4, N[1] + 1.4, 5.6, 2.6, M.scarf);
    for (const k of [-3, -0.5, 2.5]) g.px(N[0] + k, N[1] + 1.4 + (k > 0 ? 0.6 : 0), { tone: -0.18 });
    // The hood: a shell with a peak, the face deep inside it.
    g.begin(4.7);
    const hd = hp(-1, -0.6); g.blob(hd[0], hd[1], B.hrx + 1.4, B.hry + 1.3, M.cloak, tilt);
    tri(c, hp(-8.6, -3.6), hp(-4.6, -8), hp(-11.4, -8.8), M.cloak, 1);
    g.begin(5);
    const f = hp(1.6, 0.8); g.blob(f[0], f[1], 6.2, 5.9, M.skin, tilt);
    // shade under the hood, a fringe of hair
    for (let k = -4; k <= 7; k++) { const q = hp(k, -4.4 + Math.abs(k - 1.5) * 0.24); g.px(q[0], q[1], { mat: M.hair, own: true }); if (k % 3 === 0) g.px(q[0], q[1] + 1, { mat: M.hair, own: true }); else g.px(q[0], q[1] + 1, { tone: -0.24, own: true }); }
    // Mask over nose and mouth.
    for (let y = 1.6; y <= 7; y += 0.5) for (let x = -5; x <= 8; x += 0.5) { const q = hp(x, y); g.px(q[0], q[1], { mat: M.mask, own: true }); }
    for (let k = -3; k <= 7; k++) { const q = hp(k, 1.6); g.px(q[0], q[1], { tone: 0.16, own: true }); }
    for (const [x, y] of [[5.6, 3.4], [4.4, 4.6], [6, 5.4]]) { const q = hp(x, y); g.px(q[0], q[1], { tone: -0.18 }); }
    // Sharp eyes, violet; they are the only bright thing in the hood.
    eye(c, hp(-1, -1.6), 3, 2, "#a05aff", { white: "#f6f0ff" });
    eye(c, hp(4.8, -1.6), 3, 2, "#a05aff", { white: "#f6f0ff" });
    if (p.eye === 1) glow(c, hp(3, -1)[0], hp(3, -1)[1], 3, "#b05aff", 0.35, 7);
  },

  nearHand: (c) => {
    const { g, p, HA } = c;
    if (!(p.e > 0 && p.e < 1)) knife(c, HA[0], HA[1], p.wa);
    g.begin(6.5);
    hand(c, 0, 2);
    if (p.fl > 0) { g.px(HA[0] + Math.cos(p.wa) * 5, HA[1] + Math.sin(p.wa) * 5 - 1, { make: true, em: "#ffffff" }); glow(c, HA[0] + Math.cos(p.wa) * 5, HA[1] + Math.sin(p.wa) * 5, 3, "#b05aff", 0.6); }
    return true;
  },
  farHand: (c) => {
    const { p, HB } = c;
    if (!(p.e > 0 && p.e < 1)) knife(c, HB[0], HB[1], p.wb, 6);
    hand(c, 1, 1.9);
    return true;
  },

  front: (c) => {
    // the knives in flight, one each way, each dragging violet afterimages
    const { g, p, HA, HB } = c;
    if (!(p.e > 0 && p.e < 1)) return;
    for (const [o, dir, reach] of [[HA, 0, 15], [HB, Math.PI, 13]] as [Pt, number, number][]) {
      const s = dir ? -1 : 1, x = o[0] + s * (4 + p.e * reach), y = o[1] - 1 - p.e * 2;
      for (let k = 1; k < 7; k++) { const tx = x - s * k * 2; if ((tx - o[0]) * s > 2) { g.px(tx, y, { air: true, em: alpha(k < 3 ? "#f0e0ff" : "#b05aff", 0.9 - k * 0.12) }); if (k < 4) g.px(tx, y + 1, { air: true, em: alpha("#6a2ab8", 0.6 - k * 0.1) }); } }
      knife(c, x, y, dir, 6.5);
      glow(c, x + s * 3, y, 3, "#b05aff", 0.5, 9);
    }
  },

  // Arms cross over the chest, the body coils - then both snap open and a knife leaves each hand.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { ax: 8.4, ay: 3, wa: -2.3, bx: -8, by: 3.4, wb: -0.9, py: 1, lean: 0.06, eye: 1 },
      { ax: 9, ay: 2.4, wa: -2.4, bx: -8.6, by: 3, wb: -0.8, py: 2.2, lean: 0.12, eye: 1, hy: 0.6, fl: 1 },
      { ax: 11, ay: 0.6, wa: 0, bx: -9, by: 0.6, bb: -1, wb: Math.PI, py: 0.8, lean: 0.14, px: 1, eye: 1, e: 0.18, fx: -4.2, gx: 4.8, cloth: -1.4, tail: 2 },
      { ax: 11, ay: 0.4, wa: 0, bx: -9.4, by: 0.4, bb: -1, wb: Math.PI, py: 0.6, lean: 0.12, px: 1.2, eye: 1, e: 0.52, fx: -4.2, gx: 4.8, cloth: -1.8, tail: 1 },
      { ax: 10.4, ay: 1, wa: 0.1, bx: -8.6, by: 1.4, bb: -1, wb: 3, py: 0.6, lean: 0.08, px: 0.8, eye: 1, e: 0.9, fx: -4, gx: 4.4, cloth: -1 },
      { ax: 8, ay: 5, wa: 0.4, bx: -5, by: 5.6, wb: 1.6, lean: 0.04, e: 1 },
      { ax: 5.6, ay: 7.8, wa: 0.5, bx: -2.4, by: 7.8, wb: 0.9, fl: 1 },
      { ax: 4.6, ay: 8.8, wa: 0.5, bx: -1.4, by: 8.6, wb: 0.7 },
    ][i] as HPose),
  },
  // Flips the knife end over end and catches it without looking.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.sin(k * Math.PI); return { ax: 5.6, ay: 7.6 - s * 3.6, wa: 0.5 - (i > 0 && i < 8 ? k * TAU * 2 : 0), hx: -0.8 * s, tilt: -0.08 * s, tail: 2 * Math.sin(k * TAU), fl: i === 7 ? 1 : 0, t: i }; },
  },
};
