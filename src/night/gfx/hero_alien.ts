// Graviton, the gravity mage: a small grey-green visitor with a head too big for it, hanging a hand's breadth above
// the ground in a silver suit, a ring of light turning round its waist and a dark star over its palm.
import { type Hero, type Ctx, type HPose, type Pt, tones, glow, hand, panel, seam, rings, alpha, TAU, rnd } from "./hero";

const GRAV: [string, string, string] = ["#e0fff6", "#5af0ff", "#8a4aff"];

// A little singularity at (x, y): black heart, violet rim, a tilted ring of light and two specks in orbit.
function orb(c: Ctx, x: number, y: number, R: number, stretch = 0) {
  const { g, p } = c;
  if (R < 0.6) return;
  for (let j = -Math.ceil(R); j <= Math.ceil(R); j++) for (let i = -Math.ceil(R + stretch); i <= Math.ceil(R); i++) {
    const d = Math.hypot(i < 0 ? i / (1 + stretch / R) : i, j);
    if (d <= R) g.px(x + i, y + j, { make: true, em: d > R - 1 ? "#8a4aff" : d > R - 1.9 ? "#3a1a7a" : "#120828" });
  }
  g.px(x - R * 0.4, y - R * 0.5, { em: "#c8b0ff" });
  for (let a = 0; a < TAU; a += 0.22) {
    const rx = R + 2.6, bx = Math.cos(a) * rx, by = Math.sin(a) * rx * 0.3, tx = bx * 0.92 - by * 0.39, ty = bx * 0.39 + by * 0.92;
    if (Math.sin(a) < 0 && Math.hypot(tx, ty) < R) continue; // the far half passes behind the orb
    if (((a * 4 + p.t * 0.9) % 2) < 1.4) g.px(x + tx, y + ty, { make: true, em: Math.sin(a) > 0 ? "#e0fff6" : "#5af0ff" });
  }
  for (const k of [0, 1]) { const a = p.t * 0.7 + k * Math.PI; g.px(x + Math.cos(a) * (R + 4), y + Math.sin(a) * (R + 1.5), { air: true, em: "#e0fff6" }); }
  glow(c, x, y, Math.round(R + 3), "#8a4aff", 0.3 + R * 0.05, 8);
}
// Half of the belt of light round the waist.
function halo(c: Ctx, front: boolean) {
  const { g, p, P } = c;
  for (let a = front ? 0 : Math.PI; a < (front ? Math.PI : TAU); a += 0.14) {
    if (((a * 3 + p.t * 0.6) % 1.3) > 0.85) continue;
    g.px(P[0] + Math.cos(a) * 9, P[1] - 2.2 + Math.sin(a) * 2.5, { air: true, em: alpha(front ? "#b8fff6" : "#5af0ff", front ? 0.95 : 0.55) });
  }
}

export const ALIEN: Hero = {
  build: { leg: 10, torso: 9.2, hip: 4.4, chest: 5, arm: 10.6, armR: 1.8, legR: 1.9, hrx: 9.4, hry: 8.8, neck: 6, shW: 4.2, hipW: 1.9, foot: 3.8 },
  aura: GRAV,
  rim: "#9a7aff",
  mats: (g) => {
    const skin = g.mat(tones("#a6e6d2", "#1c2a66", "#f4fff0", 0.78, 0.55)), suit = g.mat(tones("#b8c2d8", "#1c1e44", "#ffffff", 0.82, 0.7), 3), dark = g.mat(tones("#59648a", "#0c0c26", "#c8d4ff", 0.8, 0.45), 2);
    return { skin, top: suit, suit, arm: suit, hand: dark, hips: dark, leg: suit, shin: dark, shoe: dark, dark, eye: g.mat(tones("#0c0a18", "#000000", "#3a4070", 0.5, 0.35), 6) };
  },
  stance: { air: 1.8, fa: 0.55, ga: 0.5, fx: -2.2, gx: 2.4, ax: 9.8, ay: 9.6, bx: -3, by: 7.6, wk: 1 },
  // it does not run, it glides: legs trailing, body tipped forward
  carry: (u) => ({ fx: -4.6, fy: 1.4 + 0.3 * Math.sin(u * TAU), fa: 1, gx: -1, gy: 0.5, ga: 0.9, lean: 0.3, px: 1.4, py: 0.5 * Math.sin(u * TAU), air: 2.4, hx: 0.6, ax: 9.8, ay: 8.6, bx: -5, by: 5.4, wk: 1 }),

  back: (c) => halo(c, false),

  torso: (c) => {
    const { g, p, M, N, B } = c;
    // Silver suit with dark flanks, a seam down the front, a badge that breathes.
    panel(c, M.dark, false, -2.4, 4, 0.03, -0.03);
    seam(c, 0.8, 0, 0.8, B.torso - 1, -0.16);
    for (const b of [3, 5.4]) for (let a = -2; a <= 3.6; a += 0.5) { const q = c.tp(a, b); g.px(q[0], q[1], { tone: -0.08, own: true }); }
    const bd = c.tp(2.6, 6.6); g.px(bd[0], bd[1], { em: "#e0fff6", own: true }); g.px(bd[0] - 1, bd[1], { em: "#5af0a0", own: true }); g.px(bd[0], bd[1] + 1, { em: "#5af0a0", own: true }); g.px(bd[0] + 1, bd[1], { em: "#5af0a0", own: true }); g.px(bd[0], bd[1] - 1, { em: "#5af0a0", own: true });
    glow(c, bd[0], bd[1], 3, "#5af0a0", 0.35 + 0.12 * Math.sin(p.t), 6);
    // The collar ring of the suit, three lights on it.
    g.begin(4.1);
    g.blob(N[0] + 0.4, N[1] + 1.2, 5.3, 2.1, M.dark);
    for (const k of [-2.6, 0.6, 3.6]) g.px(N[0] + k, N[1] + 1.6, { em: (k + p.t * 0.5) % 3 < 1.5 ? "#5af0ff" : "#2a7aa8" });
  },

  head: (c) => {
    const { g, p, M, H, hp, B } = c, tilt = p.tilt;
    // Two thin feelers with lit tips; they trail when it moves.
    g.begin(4.5);
    for (const s of [-1, 1]) {
      const a = hp(s * 3 - 0.4, -8), m = hp(s * 5 - p.ear * 1.4, -12), e = hp(s * 6.4 - 0.6 - p.ear * 2.6, -15);
      g.line(a[0], a[1], m[0], m[1], { mat: M.skin, make: true }); g.line(m[0], m[1], e[0], e[1], { mat: M.skin, make: true });
      g.blob(e[0], e[1], 1.5, 1.5, M.skin); g.px(e[0], e[1], { em: "#e0fff6" }); g.px(e[0] - 1, e[1], { em: "#5af0a0" });
      glow(c, e[0], e[1], 2, "#5af0a0", 0.4, 8);
    }
    // A great domed skull narrowing to a small chin.
    g.begin(5);
    g.blob(H[0], H[1], B.hrx, B.hry, M.skin, tilt);
    const dm = hp(-1.4, -2.4), ch = hp(3.2, 5.6);
    g.blob(dm[0], dm[1], 9, 8.2, M.skin, tilt); g.blob(ch[0], ch[1], 5, 4.2, M.skin, tilt);
    for (const [x, y] of [[-5.6, -6.4], [-3.4, -7.6], [-6.8, -3.6]]) { const q = hp(x, y); g.px(q[0], q[1], { tone: 0.1 }); }
    // Huge black eyes that reflect the orb; no nose, a slit of a mouth.
    g.begin(5.4);
    if (p.blink > 0.5 || p.eye === 2) {
      const a = hp(-3.4, 1.4), b = hp(2, 0.2), d = hp(5, 0.4), e = hp(8.4, -0.2);
      g.line(a[0], a[1], b[0], b[1], { em: "#1c2a66" }); g.line(d[0], d[1], e[0], e[1], { em: "#1c2a66" });
    } else {
      const wide = p.eye === 1 ? 0.8 : 0;
      g.slab([hp(-4, -0.6 - wide), hp(1.4, -3 - wide), hp(2.8, 1.2), hp(-0.6, 3.8)], M.eye, 1.2);
      g.slab([hp(4.6, -2), hp(8.6, -2.8 - wide), hp(8.6, 1.6), hp(5.8, 3)], M.eye, 1);
      for (const [x, y, col] of [[-1, -1, "#e0fff6"], [0, -1, "#5af0ff"], [0.8, 1.6, "#8a4aff"], [6.6, -1.2, "#e0fff6"], [7.4, 1, "#8a4aff"]] as [number, number, string][]) { const q = hp(x, y); g.px(q[0], q[1], { em: col }); }
    }
    const n = hp(5, 4.6); g.px(n[0], n[1], { tone: -0.3 }); g.px(n[0] + 1.6, n[1], { tone: -0.3 });
    const m = hp(4.6, 6.8); g.px(m[0], m[1], { em: "#2a4a6a" }); g.px(m[0] + 1, m[1], { em: "#2a4a6a" }); if (p.mo > 0.4) { g.px(m[0], m[1] + 1, { em: "#2a4a6a" }); g.px(m[0] + 1, m[1] + 1, { em: "#2a4a6a" }); }
  },

  nearHand: (c) => {
    const { p, HA } = c;
    hand(c, 0, 1.9);
    if (!(p.e > 0)) orb(c, HA[0] + 4.4, HA[1] - 2.4 - Math.sin(p.t * 0.8) * 0.7 - p.wk * 1.6, 2.2 + p.wk * 0.9);
    return true;
  },

  front: (c) => {
    const { g, p, HA } = c;
    halo(c, true);
    // pebbles let go of the ground while it gathers
    if (p.e2 > 0) for (let k = 0; k < 7; k++) { const x = -13 + k * 4.4 + rnd(k) * 2, u = (p.e2 * (0.6 + rnd(k * 3) * 0.6)) % 1; g.px(x, -1 - u * 11, { air: true, em: alpha(k % 2 ? "#b8c2d8" : "#8a4aff", 1 - u * 0.7) }); if (k % 3 === 0) g.px(x + 1, -1 - u * 11, { air: true, em: alpha("#59648a", 1 - u * 0.7) }); }
    // the orb thrown: it stretches as it goes and space ripples round it
    if (p.e > 0) {
      const x = HA[0] + 5 + p.e * 15, y = HA[1] - 4 + p.e * 2;
      rings(c, x - 2, y, Math.PI, p.e * 0.8, GRAV, 3, 0.9, 12);
      orb(c, x, y, 3.4, 3 * (1 - p.e * 0.5));
    }
  },

  // Lifts the orb overhead where it swells and the pebbles rise, then pitches it forward like a shot.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { ax: 5, ay: -2, ab: -1, bx: -2, by: 5, wk: 1.3, air: 2.2, e2: 0.2, eye: 1 },
      { ax: 2.6, ay: -8.4, ab: -1, bx: -4, by: 2, bb: -1, wk: 1.9, air: 3, e2: 0.5, eye: 1, hy: -0.6, tilt: -0.1, ear: 1 },
      { ax: 2, ay: -9, ab: -1, bx: -4.6, by: 1, bb: -1, wk: 2.5, air: 3.6, e2: 0.8, eye: 1, hy: -0.8, tilt: -0.14, lean: -0.1, ear: 1 },
      { ax: 10, ay: -1, ab: -1, bx: -5, by: 5, wk: 0, air: 2.6, lean: 0.3, px: 1.4, eye: 1, mo: 1, e: 0.15, hx: 1, ear: -1 },
      { ax: 10.2, ay: 0.6, bx: -5.4, by: 5.6, wk: 0, air: 2.2, lean: 0.28, px: 1.6, eye: 1, mo: 1, e: 0.55, hx: 1, ear: -1 },
      { ax: 9.6, ay: 2, bx: -4.6, by: 6.4, wk: 0, air: 2, lean: 0.16, px: 1, e: 0.95, ear: -0.5 },
      { ax: 9, ay: 4, bx: -3.6, by: 7.2, wk: 0.2, lean: 0.06, eye: 3 },
      { ax: 9.8, ay: 9, wk: 0.7, eye: 3 },
    ][i] as HPose),
  },
  // Lets the orb roll from one hand across its shoulders to the other and back.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.sin(k * Math.PI); return { ax: 9.8 - s * 4, ay: 9.6 - s * 10, ab: s > 0.5 ? -1 : 1, wk: 1 + s * 0.5, tilt: 0.12 * Math.sin(k * TAU), air: 1.8 + s, ear: Math.sin(k * TAU), eye: s > 0.6 ? 3 : 0, t: i * 1.5 }; },
  },
};
