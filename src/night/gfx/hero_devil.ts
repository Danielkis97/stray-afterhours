// Smoker, the hellfire mage: a red devil with the hood up, horns through it, eyes like coals, a flame in the palm.
import { type Hero, type Ctx, type HPose, type Pt, tones, chain, glow, hand, tri, seam, flame, alpha, TAU } from "./hero";

const FIRE: [string, string, string] = ["#fff6c8", "#ffb03a", "#e8501e"];

export const DEVIL: Hero = {
  build: { leg: 12, torso: 10.2, hip: 5.1, chest: 5.9, arm: 11, armR: 2.25, legR: 2.3, hrx: 8.2, hry: 7.4, neck: 5.2, shW: 4.9, hipW: 2.2 },
  aura: FIRE,
  rim: "#ff7a4a",
  mats: (g) => {
    const skin = g.mat(tones("#d8443a", "#3a0a34", "#ffc08a", 0.8, 0.5)), hood = g.mat(tones("#3a3550", "#0c0a1a", "#a79ad8", 0.8, 0.4));
    return {
      skin, hand: skin, top: hood, arm: hood, hood, leg: g.mat(tones("#2a2838", "#08060f", "#8a84b0", 0.8, 0.4)), shoe: g.mat(tones("#26222e", "#08060f", "#b0a8d0", 0.8, 0.5), 2), sole: g.mat(tones("#e8e2ea")),
      horn: g.mat(tones("#e8dcc0", "#3a2030", "#ffffff", 0.85, 0.5), 2), dark: g.mat(tones("#1e1a2a")), red: g.mat(tones("#c8323a", "#3a0a2a")),
    };
  },
  stance: { ax: 8.6, ay: 8, bx: -1.4, by: 9, wk: 1 },
  carry: (u) => ({ ax: -3.6 + 0.8 * Math.cos(u * TAU), ay: 6.6, wk: 1.1, wb: 1, bx: 3 * Math.cos(u * TAU), by: 6.8 }),

  back: (c) => {
    const { g, p, M } = c;
    // A long whip of a tail with a spade on the end.
    const t0 = c.tp(-4.6, 0.6);
    const pts = chain(c, t0[0], t0[1], Math.PI * 0.94, 10, 2.3, 1.25, 0.8, () => M.skin, (a) => 0.24 + 0.3 * Math.sin(p.tail * 1.2 + a * 3.6) + a * 0.1);
    const e = pts[pts.length - 1], q = pts[pts.length - 2], dx = e[0] - q[0], dy = e[1] - q[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    tri(c, [e[0] - uy * 2.8, e[1] + ux * 2.8], [e[0] + uy * 2.8, e[1] - ux * 2.8], [e[0] + ux * 4.6, e[1] + uy * 4.6], M.skin, 0.9);
  },

  torso: (c) => {
    const { g, p, M, B } = c;
    // Hoodie: pouch pocket, drawstrings, and a sigil over the heart that burns through the cloth.
    for (let a = -3; a <= 4.4; a += 0.5) { const q = c.tp(a, 4.4); g.px(q[0], q[1], { tone: -0.18, own: true }); }
    seam(c, -3, 0, 1, 4.4, -0.14); seam(c, 4.4, 0, 1, 4.4, -0.14);
    const d0 = c.tp(0.4, B.torso - 0.4), d1 = c.tp(2.8, B.torso - 0.6);
    g.line(d0[0], d0[1], d0[0] - 0.4, d0[1] + 3.6, { em: "#d8d2ea", own: true }); g.line(d1[0], d1[1], d1[0] + 0.4, d1[1] + 3, { em: "#d8d2ea", own: true });
    const s = c.tp(1.6, 6.4), pulse = 0.75 + 0.25 * Math.sin(p.t * 1.3);
    for (const [dx, dy] of [[0, -2], [-2, 1], [2, 1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, -1]]) g.px(s[0] + dx, s[1] + dy, { em: Math.abs(dx) + Math.abs(dy) > 1 ? "#ff7a2a" : "#ffd25c", own: true });
    glow(c, s[0], s[1], 3, "#ff7a2a", 0.4 * pulse, 6);
  },

  head: (c) => {
    const { g, p, M, H, hp, B } = c, tilt = p.tilt;
    const horn = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) => { const a = hp(x0, y0), b = hp(x1, y1), d = hp(x2, y2); g.limb(a[0], a[1], b[0], b[1], 2, 1.5, M.horn); g.limb(b[0], b[1], d[0], d[1], 1.5, 0.5, M.horn); g.px(a[0], a[1] + 1, { tone: -0.3 }); };
    g.begin(4.3);
    horn(4.8, -5.4, 8, -9.6, 6.6, -14);
    // The hood: a dark shell round the head with a peak at the back.
    g.begin(4.6);
    const hd = hp(-1.4, -0.4); g.blob(hd[0], hd[1], B.hrx + 1.5, B.hry + 1.5, M.hood, tilt);
    tri(c, hp(-9, -4), hp(-5.5, -8), hp(-11.5, -9.5), M.hood, 1);
    g.begin(5);
    const f = hp(1.3, 0.8); g.blob(f[0], f[1], 7.3, 6.5, M.skin, tilt);
    // shade under the rim of the hood
    for (let k = -4; k <= 7; k++) { const q = hp(k, -5 + Math.abs(k - 1.5) * 0.22); g.px(q[0], q[1], { tone: -0.3, own: true }); g.px(q[0], q[1] + 1, { tone: -0.16, own: true }); }
    // Eyes like coals: slanted, white-hot in the middle.
    for (const [ex, ey] of [[-1.4, -1.6], [4.8, -1.6]]) {
      const q = hp(ex, ey), x = Math.round(q[0]), y = Math.round(q[1]);
      if (p.blink > 0.5 || p.eye === 2) { for (let k = 0; k < 3; k++) g.px(x + k, y + 1, { em: "#3a0a1c" }); continue; }
      for (let k = 0; k < 3; k++) { g.px(x + k, y + 1, { em: "#ffb03a" }); g.px(x + k, y + (k === 0 ? 0 : 2), { em: k === 0 ? "#ff7a2a" : "#ffd25c" }); }
      g.px(x + 1, y + 1, { em: "#ffffff" }); g.px(x + 2, y, { em: "#ffd25c" });
      for (let k = -1; k < 4; k++) g.px(x + k, y - 1 + (k > 1 ? 1 : 0) * (p.eye === 1 ? 1 : 0), { em: "#3a0a1c" });
      glow(c, x + 1, y + 1, 2, "#ffb03a", 0.35, 7);
    }
    // A wide grin with fangs, a goatee.
    const m = hp(3.6, 3.8);
    for (let k = 0; k < 6; k++) g.px(m[0] + k, m[1] - (k === 5 ? 1 : 0), { em: p.mo > 0.4 ? "#5a0a1c" : "#4a0a1c" });
    g.px(m[0] + 1, m[1] + (p.mo > 0.4 ? 1 : 0), { em: "#ffffff" }); g.px(m[0] + 4, m[1] + (p.mo > 0.4 ? 1 : 0), { em: "#ffffff" });
    if (p.mo > 0.4) for (let k = 0; k < 5; k++) g.px(m[0] + k, m[1] + 1, { em: k === 1 || k === 4 ? "#ffffff" : "#7a1024" });
    tri(c, hp(3.4, 6.2), hp(7, 6.2), hp(5.6, 9.8), M.dark, 0.7);
    // Near horn curls up through the hood.
    g.begin(5.6);
    horn(-4.6, -5.6, -8.2, -9.8, -6.6, -14.4);
  },

  nearHand: (c) => {
    const { p, HA } = c;
    hand(c, 0, 2.2);
    // the flame sits in the open palm; on the run it streams back
    if (p.wk > 0 && !(p.e > 0)) flame(c, HA[0] + 0.5, HA[1] - 2.4, 1.3 + p.wk * 1.1, p.t, FIRE, p.wb ? -0.45 : 0);
    return true;
  },

  front: (c) => {
    // the fireball on its way, a comet with a tail of embers
    const { g, p, HA } = c;
    if (!(p.e > 0)) return;
    const x = HA[0] + 5 + p.e * 14, y = HA[1] - 2 - Math.sin(p.e * 2.4) * 1.5, r = 3.6;
    for (let k = 1; k < 9; k++) { const tx = x - k * 2.3, ty = y + Math.sin(k * 1.3 + p.t) * (0.6 + k * 0.2); if (tx > HA[0]) for (let j = -1; j <= 1; j++) g.px(tx, ty + j * (1 - k / 9) * 2, { air: true, em: alpha(k < 3 ? "#ffd25c" : k < 6 ? "#ff8a2a" : "#e8501e", 1 - k * 0.09) }); }
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d <= r) g.px(x + i, y + j, { make: true, em: d < 1.4 ? "#fffbe0" : d < 2.6 ? "#ffc23a" : "#f0641e" }); }
    glow(c, x, y, 7, "#ff8a2a", 0.9, 9);
  },

  // The flame swells between the palms, is drawn back over the shoulder and thrown like a stone.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { ax: 6.4, ay: 5, bx: 0.6, by: 5.4, wk: 1.5, py: 1, lean: 0.06, eye: 1 },
      { ax: 5.6, ay: 4.2, bx: 1.4, by: 4.6, wk: 2.2, py: 1.6, lean: 0.02, eye: 1, mo: 1 },
      { ax: -1.6, ay: -4, ab: -1, bx: 3.4, by: 3, wk: 2.6, py: 0.8, lean: -0.2, hx: -0.8, eye: 1, mo: 1, fx: -3.6, gx: 3.6, tail: 2 },
      { ax: 10.6, ay: -0.6, bx: -3.4, by: 6.4, wk: 0, py: 0.6, lean: 0.3, px: 2, hx: 1.2, eye: 1, mo: 1, e: 0.16, fx: -4.4, gx: 5.6, cloth: -1, tail: -1.5 },
      { ax: 10.6, ay: 1, bx: -3.8, by: 6.6, wk: 0, py: 0.6, lean: 0.28, px: 2.2, hx: 1.2, eye: 1, mo: 1, e: 0.6, fx: -4.4, gx: 5.6, tail: -1 },
      { ax: 9.4, ay: 3, bx: -2.6, by: 7.6, wk: 0, lean: 0.16, px: 1.4, eye: 3, e: 1.05, fx: -3.8, gx: 4.8 },
      { ax: 7.8, ay: 4.6, bx: -1.6, by: 8.6, wk: 0.3, lean: 0.06, px: 0.6, eye: 3 },
      { ax: 8.6, ay: 8, wk: 0.7 },
    ][i] as HPose),
  },
  // Tosses the flame from palm to palm.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.sin(k * Math.PI); return { ax: 8.6 - s * 1.5, ay: 8 - s * 2.4, bx: -1.4 + s * 5, by: 9 - s * 4.6, wk: 1 + s * 0.8, tail: 2 * Math.sin(k * TAU), tilt: 0.08 * s, eye: 3, t: i * 1.7 }; },
  },
};
