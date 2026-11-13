// Mic Drop, the sound monk: a wide-mouthed frog in a big blue hoodie, headphones over the skull, gold on the chest.
import { type Hero, type Ctx, type HPose, type Pt, tones, glow, hand, seam, rings, alpha, TAU } from "./hero";

const SOUND: [string, string, string] = ["#f4ffd0", "#8cf05a", "#2e9a3a"];
// The mouth, where the sound comes out.
const mouth = (c: Ctx): Pt => c.hp(9.4, 3.2);

export const FROG: Hero = {
  build: { leg: 10.6, torso: 10, hip: 5.8, chest: 6.3, arm: 10.6, armR: 2.25, legR: 2.2, hrx: 9.4, hry: 6.6, neck: 4.4, shW: 5.2, hipW: 2.5, foot: 5.2 },
  aura: SOUND,
  rim: "#7ad8ff",
  mats: (g) => {
    const skin = g.mat(tones("#6ccc4a", "#0e2a4a", "#f0ffa0", 0.78, 0.5)), hoodie = g.mat(tones("#3a6ee0", "#100e3a", "#b8d8ff", 0.8, 0.45));
    return {
      skin, hand: skin, top: hoodie, arm: hoodie, hoodie, hips: hoodie, leg: g.mat(tones("#2c2e44", "#0a0a18", "#9aa4d0", 0.8, 0.4)), shin: skin,
      shoe: g.mat(tones("#f0ece4", "#4a4468", "#ffffff", 0.7, 0.5), 1), sole: g.mat(tones("#d8443a")),
      belly: g.mat(tones("#eef0a8", "#4a6a4a", "#ffffe0", 0.7, 0.5)), gold: g.mat(tones("#f4c23e", "#5a2a14"), 3), dark: g.mat(tones("#262834", "#08080f", "#9098c0", 0.8, 0.5), 2),
      steel: g.mat(tones("#aab2c8", "#1a1c34", "#ffffff", 0.8, 0.7), 4), red: g.mat(tones("#e0443c", "#3a0a2a")),
    };
  },
  stance: { ax: 8, ay: 4.4, wa: -1.05, bx: -0.6, by: 9 },
  carry: (u) => ({ ax: 6.6 - Math.cos(u * TAU), ay: 4.6 + 0.5 * Math.sin(u * 2 * TAU), wa: -1.2 }),

  torso: (c) => {
    const { g, M, B } = c;
    // Oversized hoodie: pouch, white drawstrings, a fat gold chain with a medallion.
    for (let a = -3.4; a <= 4.6; a += 0.5) { const q = c.tp(a, 4.6); g.px(q[0], q[1], { tone: -0.18, own: true }); }
    seam(c, -3.4, 0, 0.8, 4.6, -0.14); seam(c, 4.6, 0, 0.8, 4.6, -0.14);
    const d0 = c.tp(-0.4, B.torso - 0.6), d1 = c.tp(3.2, B.torso - 0.8);
    g.line(d0[0], d0[1], d0[0] - 0.4, d0[1] + 3.4, { em: "#f4f4fa", own: true }); g.line(d1[0], d1[1], d1[0] + 0.4, d1[1] + 2.8, { em: "#f4f4fa", own: true });
    for (const [a, b] of [[-2.6, 9.4], [-1.8, 8.2], [-0.8, 7.2], [0.4, 6.6], [2.6, 6.6], [3.8, 7.2], [4.8, 8.2], [5.4, 9.2]]) { const q = c.tp(a, b); g.px(q[0], q[1], { mat: M.gold }); }
    g.begin(3.5);
    const md = c.tp(1.5, 5.6); g.blob(md[0], md[1], 2.1, 2.1, M.gold); g.px(md[0], md[1], { tone: -0.3 }); g.px(md[0] - 1, md[1] - 1, { em: "#ffffff" });
  },

  head: (c) => {
    const { g, p, M, H, hp, B } = c, tilt = p.tilt;
    // Headphone band behind the eye bulbs, far cup.
    g.begin(4.6);
    const fc = hp(9, 0.4); g.blob(fc[0], fc[1], 2, 3, M.dark);
    g.begin(5);
    g.blob(H[0], H[1], B.hrx, B.hry, M.skin, tilt);
    for (let a = 0; a <= 1; a += 0.04) { const q = hp(-8.6 + a * 17.4, -1.4 - Math.sin(a * Math.PI) * 7.2); g.px(q[0], q[1], { mat: M.dark, make: true }); g.px(q[0], q[1] + 1, { mat: M.dark, make: true }); }
    // Pale throat; it swells like a drum before the drop.
    g.begin(5.2);
    const th = hp(3 + p.wb * 0.6, 4.6 + p.wb * 1.6); g.blob(th[0], th[1], 6.4 + p.wb * 1.4, 2.5 + p.wb * 2.4, M.belly, tilt);
    // Eye bulbs on top of the head, lids half down.
    for (const [ex, ey, r] of [[-3.6, -5.4, 3.5], [4.6, -5.6, 3.3]]) {
      g.begin(5.4);
      const q = hp(ex, ey); g.blob(q[0], q[1], r, r, M.skin);
      const x = Math.round(q[0]) - 1, y = Math.round(q[1]) - 1;
      if (p.blink > 0.5 || p.eye === 2) { for (let k = 0; k < 4; k++) g.px(x + k, y + 1, { em: "#1e4a2a" }); continue; }
      for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) g.px(x + k, y + j, { em: "#fbf8ec" });
      for (let j = 0; j < 2; j++) for (let k = 2; k < 4; k++) g.px(x + k, y + 1 + j, { em: "#14111f" });
      g.px(x + 2, y + 1, { em: "#ffffff" });
      for (let k = -1; k < 5; k++) g.px(x + k, y - (p.eye === 3 ? 1 : 0), { em: "#3f9a3a" });
      if (p.eye === 1) { g.px(x + 2, y + 1, { em: "#3f9a3a" }); g.px(x + 3, y + 1, { em: "#3f9a3a" }); }
    }
    // The mouth runs right across the face; open, it is most of the head.
    const m0 = hp(-3.6, 2.4), m1 = mouth(c);
    if (p.mo > 0.4) {
      g.begin(5.5);
      const mc = hp(5.4, 3.4); g.blob(mc[0], mc[1], 4.6, 2.2 + p.mo * 1.4, M.red, tilt);
      for (let k = -3; k <= 3; k++) g.px(mc[0] + k, mc[1] - 0.6, { em: "#5a0a1c" });
      g.px(mc[0], mc[1] + 1.6, { em: "#ff9ab0" }); g.px(mc[0] + 1, mc[1] + 1.6, { em: "#ff9ab0" });
    } else {
      g.line(m0[0], m0[1], m1[0], m1[1], { em: "#1e4a2a" });
      g.px(m0[0] - 1, m0[1] - 1, { em: "#1e4a2a" });
    }
    const n = hp(8.4, 0.2); g.px(n[0], n[1], { tone: -0.3 }); g.px(n[0] - 2, n[1] - 0.4, { tone: -0.3 });
    for (const [x, y] of [[-6.4, 1.6], [-5, 0.4], [-7, -0.6]]) { const q = hp(x, y); g.px(q[0], q[1], { tone: -0.12 }); }
    // Near headphone cup with a lit ring.
    g.begin(5.8);
    const nc = hp(-8.6, 0.8); g.blob(nc[0], nc[1], 2.8, 3.6, M.dark);
    for (let a = 0; a < TAU; a += 0.5) g.px(nc[0] + Math.cos(a) * 1.5, nc[1] + Math.sin(a) * 2.1, { em: (a + p.t * 0.4) % 2 < 1 ? "#8cf05a" : "#3aa84a" });
  },

  nearHand: (c) => {
    const { g, p, M, HA } = c, d: Pt = [Math.cos(p.wa), Math.sin(p.wa)];
    g.limb(HA[0] - d[0] * 3, HA[1] - d[1] * 3, HA[0] + d[0] * 3.4, HA[1] + d[1] * 3.4, 1.15, 1.25, M.dark);
    g.begin(6.2);
    g.blob(HA[0] + d[0] * 5.2, HA[1] + d[1] * 5.2, 2.5, 2.5, M.steel);
    for (const [i, j] of [[0, 0], [1, 1], [-1, 1], [1, -1]]) g.px(HA[0] + d[0] * 5.2 + i, HA[1] + d[1] * 5.2 + j, { tone: -0.2 });
    // the lead hangs from the handle
    for (let k = 0; k < 9; k++) g.px(HA[0] - d[0] * 3.4 - Math.sin(k * 0.5 + p.tail) * 1.4 - k * 0.3, HA[1] - d[1] * 3.4 + k, { make: true, mat: M.dark });
    g.begin(6.5);
    hand(c, 0, 2.1);
    return true;
  },

  front: (c) => {
    // the drop: rings of bass out of the mouth, a few notes riding them
    const { g, p } = c, m = mouth(c);
    if (!(p.e > 0)) return;
    rings(c, m[0] + 1, m[1] + 0.6, -0.08, p.e, SOUND, 4, 1.05, 20);
    glow(c, m[0] + 3, m[1], 5, "#8cf05a", 0.6 * (1.1 - p.e), 8);
    for (let k = 0; k < 3; k++) {
      const u = p.e - k * 0.2; if (u <= 0 || u > 1) continue;
      const x = m[0] + 4 + u * 15, y = m[1] - 6 - k * 4 + Math.sin(u * 6 + k) * 2;
      g.px(x, y, { air: true, em: "#f4ffd0" }); g.px(x + 1, y, { air: true, em: "#f4ffd0" }); g.px(x + 1, y - 1, { air: true, em: alpha("#8cf05a", 0.9) }); g.px(x + 1, y - 2, { air: true, em: alpha("#8cf05a", 0.9) }); g.px(x + 2, y - 2, { air: true, em: alpha("#8cf05a", 0.7) });
    }
  },

  // Mic to the mouth, a breath that blows the throat up like a drum, then the drop.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { ax: 10.4, ay: -1.6, wa: -0.5, lean: -0.08, wb: 0.4, bx: -1.6, by: 8, hy: -0.4 },
      { ax: 10.2, ay: -2, wa: -0.5, lean: -0.16, wb: 1, bx: -2.4, by: 7, hy: -0.8, hx: -0.6, eye: 2, py: 0.6 },
      { ax: 10.6, ay: -1.2, wa: -0.42, lean: 0.16, px: 1, wb: 0.5, bx: -4, by: 5.6, mo: 1, eye: 1, e: 0.22, py: 1.4, fx: -3.6, gx: 4.2, hx: 0.8 },
      { ax: 10.6, ay: -1.2, wa: -0.42, lean: 0.2, px: 1.2, wb: 0.2, bx: -4.4, by: 5.2, mo: 1, eye: 1, e: 0.5, py: 1.8, fx: -3.6, gx: 4.2, hx: 1 },
      { ax: 10.6, ay: -1.2, wa: -0.42, lean: 0.18, px: 1.2, bx: -4.4, by: 5.4, mo: 1, eye: 1, e: 0.78, py: 1.4, fx: -3.6, gx: 4.2, hx: 0.8 },
      { ax: 10.4, ay: -1, wa: -0.5, lean: 0.1, px: 0.6, bx: -3, by: 7, mo: 0.6, e: 1.05, py: 0.8 },
      { ax: 9.4, ay: 1.6, wa: -0.8, bx: -1.6, by: 8.4, eye: 3 },
      { ax: 8.2, ay: 4, wa: -1, eye: 3 },
    ][i] as HPose),
  },
  // Nods to a beat only it can hear and flips the mic.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, b = Math.abs(Math.sin(k * TAU * 1.5)); return { hy: b * 1.2, py: b * 0.7, tilt: 0.06 * Math.sin(k * TAU), ax: 8, ay: 4.4 - Math.sin(k * Math.PI) * 2, wa: -1.05 - (i > 1 && i < 7 ? k * TAU : 0), eye: 3, t: i }; },
  },
};
