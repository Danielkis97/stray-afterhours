// Clown Bot, the engineer: a steel robot in clown trim - ruff collar, red bulb nose, boat-sized shoes - with a
// gatling where its forearm should be.
import { type Hero, type Ctx, type HPose, type Pt, tones, glow, spark, alpha, TAU, rnd } from "./hero";

const gat = (c: Ctx) => { const d: Pt = [Math.cos(c.p.wa), Math.sin(c.p.wa)], n: Pt = [d[1], -d[0]]; return { d, n, muzzle: [c.HA[0] + d[0] * 11, c.HA[1] + d[1] * 11] as Pt }; };

export const ROBOT: Hero = {
  build: { leg: 11.6, torso: 10.4, hip: 5.4, chest: 6.2, arm: 11, armR: 2.1, legR: 2.1, hrx: 8.4, hry: 7, neck: 5, shW: 5.3, hipW: 2.5, foot: 5.8 },
  aura: ["#fff6c8", "#ffd25c", "#e8842a"],
  rim: "#6ad8ff",
  mats: (g) => {
    const steel = g.mat(tones("#b4bccc", "#1a1c38", "#ffffff", 0.82, 0.7), 4), dark = g.mat(tones("#4c5266", "#0c0c1c", "#c0c8e8", 0.8, 0.5), 2);
    return {
      steel, dark, hand: steel, top: dark, arm: dark, hips: dark, leg: dark, shoe: g.mat(tones("#e03a3c", "#3a0a2c", "#ffd0c0", 0.8, 0.6), 4), sole: g.mat(tones("#f4f0e8")),
      orange: g.mat(tones("#f08a2a", "#4a1420", "#fff0b0", 0.8, 0.55), 2), white: g.mat(tones("#f6f2ea", "#4a4468")), black: g.mat(tones("#14161e", "#000000", "#5a6080", 0.5, 0.5), 3),
      red: g.mat(tones("#e8343c", "#4a0a2c", "#ffc0c0", 0.8, 0.6), 5), gold: g.mat(tones("#f4c23e", "#5a2a14"), 3),
    };
  },
  stance: { ax: 6.4, ay: 7.6, wa: 0.06, bx: 0.6, by: 8.6 },
  carry: (u) => ({ ax: 6.4, ay: 6.8 + 0.6 * Math.sin(u * 2 * TAU), wa: -0.06 + 0.06 * Math.sin(u * TAU) }),

  back: (c) => {
    // a wind-up key in the back
    const { g, M } = c, k = c.tp(-6.2, 6.4);
    g.limb(k[0] + 2, k[1], k[0], k[1], 0.9, 0.9, M.gold);
    g.blob(k[0] - 1.6, k[1] + Math.sin(c.p.t * 0.8) * 1.8, 1.4, 2.6 - Math.abs(Math.sin(c.p.t * 0.8)) * 1.2, M.gold);
  },

  torso: (c) => {
    const { g, p, M, N, B } = c;
    // Orange chest plate bolted on, vents below, a core light behind glass.
    g.begin(3.4);
    g.slab([c.tp(-5.2, B.torso - 0.6), c.tp(6, B.torso - 0.8), c.tp(5, 3.4), c.tp(-4.2, 3.6)], M.orange, 1.4);
    for (const [a, b] of [[-3.8, 9], [4.8, 8.8], [-3.2, 4.4], [4, 4.2]]) { const q = c.tp(a, b); g.px(q[0], q[1], { tone: -0.3 }); }
    const co = c.tp(0.8, 6.6), pulse = 0.7 + 0.3 * Math.sin(p.t * 1.1);
    g.disc(co[0], co[1], 1.6, { mat: M.black });
    g.px(co[0], co[1], { em: "#e8ffff" }); g.px(co[0] - 1, co[1], { em: "#5af0ff" }); g.px(co[0], co[1] - 1, { em: "#5af0ff" }); g.px(co[0] - 1, co[1] - 1, { em: "#5af0ff" });
    glow(c, co[0], co[1], 3, "#5af0ff", 0.45 * pulse, 6);
    for (let k = 0; k < 3; k++) { const q = c.tp(-2, 2.6 - k * 0.9); for (let i = 0; i < 6; i++) g.px(q[0] + i, q[1], { tone: k % 2 ? 0.12 : -0.22 }); }
    // The ruff: orange and white pleats round the neck.
    g.begin(4.1);
    for (let k = 0; k < 7; k++) g.blob(N[0] - 5.4 + k * 1.9, N[1] + 1.4 + (k % 2) * 0.5, 1.9, 2, k % 2 ? M.white : M.orange);
  },

  sleeve: (c, side) => {
    // ball joints at shoulder and elbow
    const { g, M } = c, s = side ? c.SB : c.SA, e = side ? c.EB : c.EA;
    g.blob(s[0], s[1], 2.7, 2.7, M.orange); g.blob(e[0], e[1], 2.2, 2.2, M.steel);
  },

  head: (c) => {
    const { g, p, M, hp } = c;
    // Antenna with a yellow bulb that blinks.
    g.begin(4.6);
    const a0 = hp(-1.6, -6.6), a1 = hp(-3 - p.ear * 0.8, -12.4);
    g.line(a0[0], a0[1], a1[0], a1[1], { mat: M.dark, make: true });
    g.blob(a1[0], a1[1] - 1, 1.9, 1.9, M.gold);
    if (Math.floor(p.t / 2) % 2 === 0) { g.px(a1[0], a1[1] - 1, { em: "#fffbe0" }); glow(c, a1[0], a1[1] - 1, 3, "#ffd25c", 0.5, 8); }
    const eb = hp(-8.4, 0.2); g.blob(eb[0], eb[1], 2.3, 2.6, M.dark);
    // A box of a head with rounded corners, a seam for the jaw.
    g.begin(5);
    g.slab([hp(-7.8, -5.4), hp(-6, -7.2), hp(6.6, -7.2), hp(8.4, -5.4), hp(8.4, 4.8), hp(6.6, 6.6), hp(-6, 6.6), hp(-7.8, 4.8)], M.steel, 2);
    for (let k = -6; k <= 7; k++) { const q = hp(k, 3.4); g.px(q[0], q[1], { tone: -0.16, own: true }); }
    for (const [x, y] of [[-6.2, -5.4], [-6.2, 5], [7, 5]]) { const q = hp(x, y); g.px(q[0], q[1], { tone: -0.3, own: true }); }
    // Visor: a black band with two LED eyes; diamonds painted over and under them.
    const v = hp(-3.2, -4.2), vx = Math.round(v[0]), vy = Math.round(v[1]);
    g.rect(vx, vy, 12, 5, { mat: M.black, own: true });
    for (const ex of [1, 7]) {
      const col = p.eye === 1 ? "#ff5a4a" : "#5af0ff", hi = p.eye === 1 ? "#ffd0c0" : "#e8ffff";
      if (p.blink > 0.5 || p.eye === 2) { for (let k = 0; k < 3; k++) g.px(vx + ex + k, vy + 2, { em: col }); continue; }
      if (p.eye === 3) { g.px(vx + ex, vy + 2, { em: col }); g.px(vx + ex + 1, vy + 1, { em: hi }); g.px(vx + ex + 2, vy + 2, { em: col }); continue; }
      for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) g.px(vx + ex + k, vy + 1 + j, { em: k === 1 && j === 1 ? hi : col });
      g.px(vx + ex + 1, vy - 1, { em: "#4a6ae0" }); g.px(vx + ex + 1, vy + 5, { em: "#4a6ae0" });
    }
    g.px(vx + ((p.t * 2) % 12 | 0), vy, { tone: 0.3 });
    glow(c, vx + 6, vy + 2, 4, p.eye === 1 ? "#ff5a4a" : "#5af0ff", 0.3, 7);
    // Painted grin and the red bulb nose.
    const m = hp(1.2, 4.4);
    for (let k = 0; k < 7; k++) g.px(m[0] + k, m[1] + (k === 0 || k === 6 ? -1 : 0), { em: "#d8303a" });
    if (p.mo > 0.4) for (let k = 1; k < 6; k++) { g.px(m[0] + k, m[1] + 1, { em: "#d8303a" }); g.px(m[0] + k, m[1], { em: "#ffffff" }); }
    g.begin(5.6);
    const no = hp(5.2, 1.8); g.blob(no[0], no[1], 2.1, 2.1, M.red);
  },

  nearHand: (c) => {
    const { g, p, M, HA } = c, { d, n, muzzle } = gat(c), spin = Math.floor(p.wk) % 3;
    // housing, three barrels that take turns on top, a muzzle ring, the ammo belt hanging down
    for (let k = 0; k < 7; k++) g.px(HA[0] - 1 - k * 0.5 + Math.sin(k) * 0.6, HA[1] + 2 + k, { make: true, mat: k % 2 ? M.gold : M.dark });
    g.begin(6.1);
    g.blob(HA[0] + d[0] * 0.5, HA[1] + d[1] * 0.5, 3.3, 3.1, M.dark, p.wa);
    g.begin(6.3);
    for (let b = 0; b < 3; b++) {
      const o = (b - 1) * 1.7, a: Pt = [HA[0] + d[0] * 2.6 + n[0] * o, HA[1] + d[1] * 2.6 + n[1] * o], e: Pt = [HA[0] + d[0] * 10 + n[0] * o, HA[1] + d[1] * 10 + n[1] * o];
      g.bias = b === spin ? 0.1 : -0.08;
      g.limb(a[0], a[1], e[0], e[1], 0.95, 0.95, M.steel);
    }
    g.bias = 0;
    g.blob(HA[0] + d[0] * 9, HA[1] + d[1] * 9, 1.1, 3.1, M.dark, p.wa);
    g.blob(HA[0] + d[0] * 4.6, HA[1] + d[1] * 4.6, 1, 3, M.orange, p.wa);
    if (p.fl > 0) {
      const r = Math.round(2 + p.fl * 2);
      glow(c, muzzle[0] + d[0] * 2, muzzle[1] + d[1] * 2, r + 3, "#ffb03a", 0.95 * p.fl, 8);
      for (let k = 0; k < 4 + r * 2; k++) for (const w of [-1, 0, 1]) if (Math.abs(w) * 3 < 4 + r * 2 - k) g.px(muzzle[0] + d[0] * k + n[0] * w, muzzle[1] + d[1] * k + n[1] * w + (spin - 1), { make: true, em: k < 2 + r ? "#fffbe0" : "#ffc23a" });
      spark(c, Math.round(muzzle[0] + d[0] * 2), Math.round(muzzle[1] + d[1] * 2 + (spin - 1)), r, "#ffffff", "#ffd25c");
      // spent brass tumbling out of the breech
      for (let k = 0; k < 3; k++) { const u = (p.t * 0.37 + k * 0.33) % 1; g.px(HA[0] - 1 - u * 6 - k, HA[1] - 3 - Math.sin(u * 3) * 6 + u * 4, { make: true, mat: M.gold }); }
    }
    if (p.e > 0) for (let k = 0; k < 8; k++) g.px(muzzle[0] + Math.sin(k * 1.4 + p.e * 5) * (1 + k * 0.3) - 1, muzzle[1] - p.e * (3 + k * 2.2), { air: true, em: alpha("#d8dcec", 0.5 - k * 0.05) });
    return true;
  },

  // Plants its feet, spins the barrels up and holds the trigger down; brass flies, the recoil walks it back.
  attack: {
    n: 8,
    at: (i): HPose => {
      const brace: HPose = { py: 1.4, fx: -4, gx: 4.6, ax: 7, ay: 6.4, wa: 0, bx: 4.4, by: 6.6, lean: 0.1, eye: 1, t: i };
      if (i === 0) return { ...brace, py: 0.8, wk: 0 };
      if (i === 1) return { ...brace, wk: 1, lean: 0.12 };
      if (i >= 2 && i <= 5) return { ...brace, wk: i, fl: i % 2 ? 0.8 : 1.15, px: -0.5 - (i % 2) * 0.7 + rnd(i) * 0.4, lean: 0.02 - (i % 2) * 0.06, ax: 6.4 - (i % 2) * 0.6, wa: -0.03 - (i % 2) * 0.06, hx: -0.3, ear: -0.6 + (i % 2), mo: 1, t: i * 3.1 };
      if (i === 6) return { ...brace, wk: 0, e: 0.4, px: -0.6, lean: 0.04, eye: 3 };
      return { ...brace, py: 0.6, wk: 1, e: 1, eye: 3 };
    },
  },
  // Spins its head right round and tips the antenna.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.sin(k * Math.PI); return { tilt: 0.12 * Math.sin(k * TAU), hx: Math.sin(k * TAU) * 1.2, hy: -s, ear: Math.sin(k * TAU * 2), eye: 3, mo: 1, ax: 6.4, ay: 7.6 - s * 2, wa: 0.06 - s * 0.5, wk: i, t: i }; },
  },
};
