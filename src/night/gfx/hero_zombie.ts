// Grave Shift, the necromancer: a stooped green gravedigger still in his work shirt, ribs showing through the tear,
// a spade on his back and a lantern full of souls in his hand.
import { type Hero, type Ctx, type HPose, type Pt, tones, glow, hand, tri, seam, band, flame, alpha, TAU, leg } from "./hero";

const SOUL: [string, string, string] = ["#f0ffd8", "#8cf05a", "#3a9a4a"];
// The lantern hangs from the hand and swings by wa.
const lamp = (c: Ctx): Pt => [c.HA[0] + Math.sin(c.p.wa) * 4.4, c.HA[1] + Math.cos(c.p.wa) * 4.4];

function ghost(c: Ctx, x: number, y: number, k: number, flip: number) {
  // a small soul: round head, ragged tail, two dark eyes
  const { g } = c, a = Math.max(0.25, 1 - k * 0.6);
  for (let j = -2; j <= 3; j++) for (let i = -2; i <= 2; i++) {
    if (j < 0 && Math.abs(i) + Math.abs(j) > 3) continue;
    if (j === 3 && (i + 20) % 2 === 0) continue;
    g.px(x + i, y + j, { air: true, em: alpha(j < 1 ? SOUL[0] : SOUL[1], a) });
  }
  g.px(x - 1 + flip, y - 1, { air: true, em: alpha("#1e4a2a", a) }); g.px(x + 1 + flip, y - 1, { air: true, em: alpha("#1e4a2a", a) });
  for (let t = 1; t < 4; t++) g.px(x - flip * t * 1.5, y + 3 + t, { air: true, em: alpha(SOUL[2], a * (0.8 - t * 0.2)) });
}

export const ZOMBIE: Hero = {
  build: { leg: 11.4, torso: 10.6, hip: 5, chest: 5.8, arm: 11.6, armR: 2.1, legR: 2.25, hrx: 8.4, hry: 7.4, neck: 4.8, shW: 4.8, hipW: 2.2, stoop: 0.16 },
  aura: SOUL,
  rim: "#7af0c0",
  mats: (g) => {
    const skin = g.mat(tones("#9cc486", "#1a2450", "#f0ffc8", 0.78, 0.5)), shirt = g.mat(tones("#6f5e92", "#140c2c", "#d0c0f8", 0.8, 0.42));
    return {
      skin, hand: skin, top: shirt, arm: shirt, fore: skin, shirt, hips: g.mat(tones("#4e4a3a", "#100c1c", "#c8c0a0", 0.8, 0.4)), leg: g.mat(tones("#4e4a3a", "#100c1c", "#c8c0a0", 0.8, 0.4)),
      shoe: g.mat(tones("#3a2e2c", "#0c080e", "#b0a090", 0.8, 0.45), 1), sole: g.mat(tones("#18141a")),
      bone: g.mat(tones("#ece8cc", "#4a4460", "#ffffff", 0.75, 0.5)), brain: g.mat(tones("#ee8aa8", "#5a1a4a", "#ffd8e0", 0.78, 0.5), 2), iron: g.mat(tones("#3c3e4c", "#0a0a14", "#a8b0d0", 0.8, 0.5), 3),
      wood: g.mat(tones("#8a5e3a", "#22101c", "#f0c890", 0.8, 0.45)), steel: g.mat(tones("#9aa0b0", "#1a1c30", "#ffffff", 0.8, 0.6), 3), dark: g.mat(tones("#24202c")),
    };
  },
  stance: { ax: 7.4, ay: 5.6, bx: 3.4, by: 8.8, hx: 1.2, hy: 0.6 },
  // the shamble: both arms out in front, the lantern swinging
  carry: (u) => ({ ax: 9 + 0.6 * Math.cos(u * TAU), ay: 2.6, bx: 7.6 - 0.6 * Math.cos(u * TAU), by: 1.8, bb: -1, wa: 0.4 * Math.sin(u * TAU), hx: 1.4, lean: 0.1, tilt: 0.08 * Math.sin(u * TAU) }),

  back: (c) => {
    const { g, p, M } = c;
    // The spade across the back: shaft, D-grip, a nicked steel blade over the shoulder.
    const s0 = c.tp(3.6, -0.6), s1 = c.tp(-6.6, 13.6);
    g.limb(s0[0], s0[1], s1[0], s1[1], 0.95, 0.95, M.wood);
    g.blob(s0[0] + 0.6, s0[1] + 1, 1.7, 1.3, M.wood);
    g.slab([[s1[0] - 2.8, s1[1] - 0.4], [s1[0] + 0.8, s1[1] + 2.2], [s1[0] - 1.6, s1[1] - 6.2], [s1[0] - 4.4, s1[1] - 4.6]], M.steel, 1);
    g.px(s1[0] - 3.4, s1[1] - 5.6, { tone: -0.3 });
    // shirt tails in tatters
    g.bias = -0.14;
    const a = c.tp(-3.6, 1.4); tri(c, [a[0] - 2.4, a[1]], [a[0] + 2.4, a[1]], [a[0] - 1.6 - p.cloth * 1.6, a[1] + 5.4], M.shirt, 0.8);
    g.bias = 0;
  },

  leg: (c, side) => {
    // one boot is long gone: the near foot is bare, the trouser leg torn off at the knee
    if (side) return false;
    const { g, M } = c, m = { ...M, shin: M.skin, shoe: M.skin, sole: 0 };
    leg({ ...c, M: m }, 0);
    const k = c.KA; for (const d of [-2, 0, 2]) g.px(k[0] + d, k[1] + 1.6 + (d ? 0 : 1), { mat: M.leg });
    const a = c.FA; g.px(a[0] + 4.4, a[1] + 0.8, { tone: -0.2 }); g.px(a[0] + 3, a[1] + 1.2, { tone: -0.2 });
    return true;
  },

  torso: (c) => {
    const { g, M, B } = c;
    // Work shirt with a name tag; a tear on the near side shows ribs.
    seam(c, 1.6, 0, 1.4, B.torso - 1, -0.14);
    for (const b of [3.6, 6]) { const q = c.tp(1.6, b); g.px(q[0] + 1, q[1], { em: "#d8d0ec", own: true }); }
    const tg = c.tp(3.4, 7.6); g.rect(tg[0] - 1, tg[1] - 1, 3, 2, { em: "#f4f0e0", own: true }); g.px(tg[0], tg[1] - 1, { em: "#c8323a", own: true });
    for (let b = 2.8; b <= 6.6; b += 0.5) for (let a = -4.4; a <= -0.6 - Math.abs(b - 4.7) * 0.7; a += 0.5) { const q = c.tp(a, b); g.px(q[0], q[1], { mat: M.dark, own: true }); }
    for (const b of [3.4, 4.8, 6.2]) { const q0 = c.tp(-4, b), q1 = c.tp(-1.8, b + 0.3); g.line(q0[0], q0[1], q1[0], q1[1], { mat: M.bone, own: true }); }
    g.begin(3.4);
    band(c, 1.8, M.wood, 1, 0.5);
    // a loose collar, the tie long since chewed short
    const n0 = c.tp(1.2, B.torso + 0.4); g.limb(n0[0], n0[1], n0[0] + 0.6, n0[1] + 3.4, 1.2, 0.7, M.dark);
  },

  sleeve: (c, side) => {
    // sleeve torn off at the elbow, stitches round the wrist
    const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA;
    for (const d of [-1.6, 0, 1.6]) g.px(e[0] + d, e[1] + 1.8 + (d ? 0 : 1), { mat: M.shirt });
    g.px(e[0] + (h[0] - e[0]) * 0.7, e[1] + (h[1] - e[1]) * 0.7, { em: "#2a3a2a" }); g.px(e[0] + (h[0] - e[0]) * 0.7 + 1, e[1] + (h[1] - e[1]) * 0.7 + 1, { em: "#2a3a2a" });
  },

  head: (c) => {
    const { g, p, M, H, hp, B } = c, tilt = p.tilt + 0.06;
    g.begin(5);
    g.blob(H[0], H[1], B.hrx, B.hry, M.skin, tilt);
    // a torn ear, sunken cheeks, wisps of hair
    const er = hp(-8, 0.6); g.blob(er[0], er[1], 1.8, 2.3, M.skin); g.px(er[0] - 1, er[1] + 1, { tone: -0.3 });
    for (const [x, y] of [[-6.6, 3.6], [-5.4, 4.6], [-4.2, 5.2]]) { const q = hp(x, y); g.px(q[0], q[1], { tone: -0.16 }); }
    for (const [x0, y0, x1, y1] of [[-7, -5, -9.6, -3], [-6, -6.4, -9, -6.6], [-4, -7.2, -5.4, -9.4]]) { const a = hp(x0, y0), b = hp(x1, y1); g.line(a[0], a[1], b[0], b[1], { mat: M.dark, make: true }); }
    // The skull is open on top: brain showing, the edge stitched.
    g.begin(5.3);
    const br = hp(-0.6, -5.6); g.blob(br[0], br[1], 5.2, 2.7, M.brain, tilt);
    for (const [x, y] of [[-3, -5.6], [-1.6, -6.6], [-0.4, -5.2], [1, -6.4], [2.4, -5.4]]) { const q = hp(x, y); g.px(q[0], q[1], { tone: -0.24 }); }
    for (let k = -5; k <= 4; k += 2) { const q = hp(k, -3.4 - (Math.abs(k) > 3 ? -0.6 : 0)); g.px(q[0], q[1], { em: "#2a3a2a" }); g.px(q[0], q[1] - 1, { em: "#2a3a2a" }); }
    // One eye big and yellow, the other a red pinprick; dark sockets.
    const e1 = hp(-0.6, -0.4), e2 = hp(5.6, -0.2), blind = p.blink > 0.5 || p.eye === 2;
    g.disc(e1[0], e1[1], 3.2, { tone: -0.3 }); g.disc(e2[0], e2[1], 2, { tone: -0.3 });
    g.begin(5.5);
    if (blind) { for (let k = -2; k <= 2; k++) g.px(e1[0] + k, e1[1], { em: "#2a3a2a" }); g.px(e2[0], e2[1], { em: "#2a3a2a" }); g.px(e2[0] + 1, e2[1], { em: "#2a3a2a" }); }
    else {
      g.disc(e1[0], e1[1], 2.3, { em: "#f6f2c0" }); g.px(e1[0] + 0.8, e1[1] + 0.4, { em: "#14111f" }); g.px(e1[0] - 1, e1[1] - 1, { em: "#ffffff" });
      g.px(e2[0], e2[1], { em: "#ff4a3a" }); g.px(e2[0] + 1, e2[1], { em: "#ffb08a" }); g.px(e2[0], e2[1] + 1, { em: "#a81e1e" });
      if (p.eye === 1) { glow(c, e2[0], e2[1], 2, "#ff4a3a", 0.4, 7); glow(c, e1[0], e1[1], 3, "#8cf05a", 0.3, 7); }
    }
    // No nose to speak of; a slack jaw with a row of bad teeth; a stitched cheek.
    const n = hp(4.2, 2.4); g.px(n[0], n[1], { em: "#2a3a2a" }); g.px(n[0] + 1, n[1] + 1, { em: "#2a3a2a" });
    const m = hp(1.2, 4.4 + p.mo * 0.6), open = p.mo > 0.4 ? 2 : 1;
    for (let k = 0; k < 7; k++) for (let j = 0; j < open; j++) g.px(m[0] + k, m[1] + j, { em: j === 0 && k % 2 === 0 ? "#f0ecc8" : "#2a1a2a" });
    for (let k = 0; k < 4; k++) { const q = hp(-4.6 + k * 1.2, 0.4 + k * 1.2); g.px(q[0], q[1], { em: "#2a3a2a" }); if (k % 2) g.px(q[0] + 1, q[1] - 1, { em: "#2a3a2a" }); }
  },

  nearHand: (c) => {
    const { g, p, M, HA } = c, L = lamp(c);
    // chain, cap, the cage of the lantern and the green fire inside
    g.line(HA[0], HA[1] + 1, L[0], L[1] - 3.4, { mat: M.iron, make: true });
    g.begin(6.2);
    g.blob(L[0], L[1] - 3.2, 2.6, 1.2, M.iron);
    g.slab([[L[0] - 2.8, L[1] - 2.4], [L[0] + 2.8, L[1] - 2.4], [L[0] + 2.4, L[1] + 3.6], [L[0] - 2.4, L[1] + 3.6]], M.iron, 1);
    for (let j = -1; j <= 2; j++) for (let i = -1; i <= 1; i++) g.px(L[0] + i, L[1] + j, { em: j === 2 ? "#3a9a4a" : i === 0 && j > -1 ? "#f0ffd8" : "#8cf05a" });
    flame(c, L[0] + 0.4, L[1] + 2, 0.8 + p.wk * 0.9, p.t, SOUL, 0, 0);
    g.px(L[0] - 2, L[1] + 0.5, { mat: M.iron }); g.px(L[0] + 2, L[1] + 0.5, { mat: M.iron });
    glow(c, L[0], L[1], 4 + Math.round(p.wk * 2), "#8cf05a", 0.55 + p.wk * 0.35 + 0.08 * Math.sin(p.t * 1.7), 8);
    g.begin(6.5);
    hand(c, 0, 2.1);
    return true;
  },

  front: (c) => {
    // souls pour out of the lantern and spiral away
    const { p } = c, L = lamp(c);
    if (!(p.e > 0)) return;
    for (let k = 0; k < 3; k++) {
      const u = p.e - k * 0.18; if (u <= 0) continue;
      const a = k * 2.1 + u * 3.4, r = 3 + u * 14;
      ghost(c, Math.round(L[0] + 3 + Math.cos(a) * r * 0.9 + u * 6), Math.round(L[1] - 2 - u * 10 + Math.sin(a) * r * 0.45), u, k % 2 ? -1 : 1);
    }
  },

  // Hoists the lantern over his head; it flares, and the dead come out of it.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { ax: 8.4, ay: 2, bx: 6, by: 6, hx: 1.2, hy: 0.2, wk: 0.3, eye: 1 },
      { ax: 8, ay: -4, ab: -1, bx: 7, by: 4, bb: -1, hx: 0.8, hy: -0.4, wk: 0.7, lean: -0.06, eye: 1, mo: 1 },
      { ax: 7, ay: -8.6, ab: -1, bx: 8, by: 2.4, bb: -1, hx: 0.4, hy: -0.8, tilt: -0.12, wk: 1.6, lean: -0.12, eye: 1, mo: 1, e: 0.2, wa: 0.3 },
      { ax: 7, ay: -8.8, ab: -1, bx: 8.4, by: 2, bb: -1, hx: 0.4, hy: -0.8, tilt: -0.14, wk: 1.4, lean: -0.12, eye: 1, mo: 1, e: 0.45, wa: -0.3 },
      { ax: 7.2, ay: -8.4, ab: -1, bx: 8.4, by: 2.4, bb: -1, hx: 0.4, hy: -0.6, tilt: -0.1, wk: 1.1, lean: -0.1, eye: 1, mo: 1, e: 0.72, wa: 0.2 },
      { ax: 7.6, ay: -6, ab: -1, bx: 7, by: 4, bb: -1, hx: 0.8, wk: 0.7, lean: -0.04, mo: 1, e: 1, wa: -0.1 },
      { ax: 8, ay: 0, bx: 5, by: 7, hx: 1, wk: 0.3, e: 1.3 },
      { ax: 7.4, ay: 5, bx: 3.6, by: 8.6, hx: 1.2, hy: 0.6 },
    ][i] as HPose),
  },
  // His head drops onto his shoulder; he pushes it back up with a groan.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.sin(k * Math.PI); return { tilt: 0.5 * s, hx: 1.2 + 2 * s, hy: 0.6 + 2.2 * s, bx: 3.4 + (k > 0.5 ? 3 * s : 0), by: 8.8 - (k > 0.5 ? 9 * s : 0), bb: k > 0.5 ? -1 : 1, mo: s > 0.5 ? 1 : 0, wa: 0.3 * Math.sin(k * TAU), t: i }; },
  },
};
