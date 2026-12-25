// Graviton, the gravity mage: a drop that floats. A great smooth dome of a head with two long feelers and eyes like the
// night sky, a violet robe that runs out into a point instead of feet, arms spread, a dark star over the open hand and a
// small system of planets turning round the waist. Never walks: leans, and the ground goes by.
import { type Hero, type Ctx, type HPose, type Pt, tones, glow, rings, alpha, clamp, rnd, TAU } from "./hero";
import { ALIEN as ALIEN0 } from "./hero_alien";
import { art, sway, type Ink } from "./anime";

const GRAV: [string, string, string] = ["#e0fff6", "#5af0ff", "#8a4aff"];
/** Eyes by mood, near and far: k the night in them, v its violet edge, w c p stars. */
const EYES: Record<string, string[][]> = {
  open: [["k.kkkk...", "kkkkkkkk.", "kkwwkkkkk", "vkwwkkkkk", "vkkkkkckk", ".vkkkkkkv", "..vkkpkv.", "...vvvv.."], [".kkkk.k", "kkkkkkk", "kkkwwkk", "kkkwwkk", "kkkkkkk", "vkckkkv", ".vkkkv.", "..vvv.."]],
  fierce: [["kkk......", "kkkkkk...", "kkwwkkkkk", "vkwkkkkkk", "vkkkkkckk", ".vkkkkkk.", "..vvvvv.."], ["....kkk", "..kkkkk", "kkkwwkk", "kkkwkkk", "vkkkckv", ".vkkkv.", "..vvv.."]],
  shut: [[".........", ".........", ".........", "kk.....kk", ".kkkkkkk.", "...kkk..."], [".......", ".......", ".......", ".k...kk", "..kkkk.", "......."]],
  glad: [[".........", ".........", "...kkk...", ".kkkkkkk.", "kk.....kk", "........."], [".......", ".......", "..kkk..", ".kkkkk.", ".k...kk", "......."]],
  pinch: [[".........", "kkk......", "..kkkk...", "....kkkkk", "..kkkk...", "kkk......"], [".......", "....kk.", "..kkk..", ".kkk...", "..kkk..", "....kk."]],
};
/** The robe from the chest to its tip, as points with a thickness; it swings and trails like a tail. */
function drop(c: Ctx): [number, number, number][] {
  const { p, P, N } = c, f = clamp(p.cloth, -1.6, 2.4), s = Math.sin(p.t * 0.8), a = p.tail;
  return [[N[0], N[1] + 4, 6.4], [P[0] - 0.4 - f * 0.5, P[1] - 1, 7.6], [P[0] - 1.6 - f * 2, P[1] + 5.4 - Math.max(0, f) * 0.4, 5.6], [P[0] - 4 - f * 4 - 0.6 * a, P[1] + 10.6 - Math.max(0, f) * 1.6, 3.2], [P[0] - 8 - f * 5.6 - 1.4 * a, P[1] + 14.4 - Math.max(0, f) * 3 + s * 0.4, 1.5], [P[0] - 12 - f * 6.4 - 1.6 * a, P[1] + 14 - Math.max(0, f) * 3.6 - a, 0.5]];
}
/** A dark star at (x, y): black heart, violet rim, a tilted ring of light and two specks in orbit. */
function orb(c: Ctx, x: number, y: number, R: number, stretch = 0) {
  const { g, p } = c; if (R < 0.6) return;
  for (let j = -Math.ceil(R); j <= Math.ceil(R); j++) for (let i = -Math.ceil(R + stretch); i <= Math.ceil(R); i++) { const d = Math.hypot(i < 0 ? i / (1 + stretch / R) : i, j); if (d <= R) g.px(x + i, y + j, { make: true, em: d > R - 1 ? "#a06aff" : d > R - 1.9 ? "#4a1a9a" : "#120828" }); }
  g.px(x - R * 0.4, y - R * 0.5, { em: "#f0e0ff" });
  for (let a = 0; a < TAU; a += 0.2) {
    const rx = R + 2.8, bx = Math.cos(a) * rx, by = Math.sin(a) * rx * 0.3, tx = bx * 0.92 - by * 0.39, ty = bx * 0.39 + by * 0.92;
    if (Math.sin(a) < 0 && Math.hypot(tx, ty) < R) continue; // the far half passes behind it
    if (((a * 4 + p.t * 0.9) % 2) < 1.5) g.px(x + tx, y + ty, { make: true, em: Math.sin(a) > 0 ? "#e0fff6" : "#5af0ff" });
  }
  for (const k of [0, 1]) { const a = p.t * 0.7 + k * Math.PI; g.px(x + Math.cos(a) * (R + 4), y + Math.sin(a) * (R + 1.5), { air: true, em: "#e0fff6" }); }
  glow(c, x, y, Math.round(R + 3), "#8a4aff", 0.35 + R * 0.05, 8);
}
/** Half of the system round the waist: a thin orbit, three large planets and three small ones that take each other's place once a loop. */
function system(c: Ctx, front: boolean) {
  const { g, p, P, look: L } = c, k = p.orbit ?? 1, lit = L && L.rank >= 3 ? L.cols : null, f = clamp(p.cloth, 0, 2) * 0.1; if (k < 0.1) return;
  const at = (a: number, r = 20): Pt => { const x = Math.cos(a) * r * k, y = Math.sin(a) * r * 0.27 * k; return [P[0] - 1.4 + x * 0.98 + y * 0.2, P[1] + 2 - x * (0.12 + f) + y]; };
  g.begin(front ? 7.5 : 0.3);
  if (lit) for (let a = front ? 0 : Math.PI; a < (front ? Math.PI : TAU); a += 0.035) for (const [r, col, gap] of [[22.4, lit[1], 5], [20, lit[2], 3], [24.6, lit[0], 9]] as [number, string, number][]) { if (Math.floor(a * 9 + r) % gap) { const q = at(a, r); g.px(q[0], q[1], { air: true, em: alpha(col, 0.8) }); } }
  else for (let a = front ? 0 : Math.PI; a < (front ? Math.PI : TAU); a += 0.05) if (((a * 5 + p.t * 0.6) % 1.4) < 0.9) { const q = at(a); g.px(q[0], q[1], { air: true, em: alpha(front ? "#b8fff6" : "#5af0ff", front ? 0.9 : 0.5) }); }
  for (let i = 0; i < 6; i++) {
    const a = ((p.t / 8) * 2 + i + 0.5) * (TAU / 6); if (Math.sin(a) > 0 !== front) continue;
    const q = at(a), big = i % 2 === 0, r = big ? 2.9 : 1.7, m = big ? c.M.planet : c.M.moon;
    g.blob(q[0], q[1], r, r, m);
    if (lit) g.lights.push({ x: q[0], y: q[1], z: 9, c: lit[1], p: 0.5, r: 8 });
    if (big) for (let x = -4.4; x <= 4.4; x += 0.5) if (Math.abs(x) > 2.4 || front) g.px(q[0] + x, q[1] + 0.6 - x * 0.28, { make: true, em: lit ? lit[0] : "#ffe0a8" });
  }
}

export const ALIEN: Hero = {
  ...ALIEN0,
  build: { leg: 17, torso: 12.4, hip: 5, chest: 5.4, arm: 18, armR: 1.5, legR: 1.8, hrx: 13, hry: 11, neck: 9.4, shW: 5, hipW: 1.8, foot: 3, head: 1, hover: 6 },
  mats: (g) => {
    const m = ALIEN0.mats(g), robe = g.mat(tones("#6444dc", "#140640", "#d0b4ff", 0.8, 0.5));
    return { ...m, skin: 0, face: g.mat(tones("#a4ece8", "#3a2a9a", "#ffffff", 0.66, 0.6)), robe, top: robe, hips: robe, arm: robe, fore: robe, lining: g.mat(tones("#38c8e0", "#1a1a7a", "#e8ffff", 0.76, 0.55)), planet: g.mat(tones("#ff8ac0", "#5a1a7a", "#fff0e0", 0.75, 0.6)), moon: g.mat(tones("#7af0e0", "#1a4a9a", "#ffffff", 0.75, 0.6)) };
  },
  stance: { ax: -8, ay: 1.6, ab: -1, bx: 7.8, by: 1, bb: 1, wk: 0.6, fx: 0, gx: 0 },
  carry: undefined,
  motion: {
    // up and down like breath; feelers and tip follow a moment later
    idle: (i, p) => { const u = (i / 8) * TAU; return { air: Math.round(1.5 + 1.5 * Math.sin(u)), py: 0, ear: 0.9 * Math.sin(u - 1.9), tail: Math.sin(u - 1.4), ax: -8 - 0.3 * Math.sin(u - 0.7), ay: 1.6 + 0.7 * Math.sin(u - 0.9), bx: 7.8 + 0.3 * Math.sin(u - 0.7), by: 1 + 0.6 * Math.sin(u - 0.9), cloth: p.cloth }; },
    // she does not step, she leans, and everything loose streams after her
    run: (i) => { const u = (i / 8) * TAU; return { lean: 0.34 + 0.03 * Math.sin(u), px: -3, py: 0, air: Math.round(1 + Math.sin(u)), hx: 2, hy: 1.4, ear: 1.4 + 0.5 * Math.sin(u - 1.2), cloth: 1.2 + 0.25 * Math.sin(u - 0.8), tail: 0.8 * Math.sin(u - 1.4), ax: -8.4, ay: -0.6 + 0.6 * Math.sin(u - 0.6), ab: -1, bx: 9.6, by: 0.6 + 0.5 * Math.sin(u - 0.6), bb: 1, wk: 0.6 }; },
    stop: (i, p) => ({ air: [1, 0, 1, 1][i], lean: p.lean * 1.6, px: p.px - 1, ear: [-2.4, -2.8, -1, 0.6][i], ax: -8 + p.lean * 6, ay: 0.6, bx: 7.8, by: -0.4, tail: [1, -1.6, -1, 0.4][i] }),
    dash: (i) => ({ lean: 0.62, px: -8, py: 0, air: 0, hx: 5, hy: 4, ear: 2.4 + (i % 2) * 0.5, cloth: 2 + (i % 2) * 0.2, tail: i % 2 ? 0.8 : -0.8, ax: -8.6, ay: 1 + (i % 2), ab: -1, bx: 8.6, by: 6.4, bb: 1, wk: 0.6, orbit: 0.8 }),
    hurt: (i, p) => ({ air: 0, px: p.px - 1, ax: -7.6, ay: -2 - p.mo * 2, bx: 7, by: -3 * p.mo, orbit: [0.72, 0.8, 0.9, 1][i], ear: [2.4, -1.6, 1, -0.4][i] }),
    // what she holds up falls when she does: the star goes out, the planets close in
    die: (i, p) => { const k = [0, 0, 0, 0.3, 0.7, 1, 1, 1, 1][i]; return { air: Math.round(p.air), px: p.px + 7 * k, py: 13 * k, ax: -6 + 3 * k, ay: 4 + 2 * k, bx: 7 - 3 * k, by: 3 * k, orbit: [0.9, 0.7, 0.5, 0.28, 0, 0, 0, 0, 0][i], off: i > 1 ? 1 : 0, cloth: -0.6 * (1 - k), tail: 0, ear: [1.6, -1, -1.6, -1, 0, 0, 0, 0, 0][i] }; },
    victory: (i, p) => { const up = [0, 0.1, 0.7, 1, 1, 0.8, 0.5, 0.2][i]; return { air: Math.round(p.air + 1), py: 0, ax: -8 - 0.4 * up, ay: 1.6 - 6 * up, ab: -1, bx: 7.8 - 1.4 * up, by: 1 - 8.4 * up, bb: up > 0.5 ? -1 : 1, wk: 0.6 + 1.2 * up, orbit: 1 + 0.16 * up, ear: 1.6 * Math.sin((i / 8) * TAU - 1) }; },
  },
  // Lifts the star beside her where it swells and the pebbles rise, then pitches it forward like a shot.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { ax: -7.6, ay: -1, bx: 7.6, by: -4, wk: 1.3, air: 1, e2: 0.2, eye: 1, lean: -0.04, ear: 0.6 },
      { ax: -8.4, ay: -3, bx: 6.8, by: -7.6, bb: -1, wk: 1.9, air: 2, e2: 0.5, eye: 1, hy: -0.4, lean: -0.1, px: -2, ear: 1.4 },
      { ax: -8.6, ay: -4.4, bx: 6.4, by: -8.6, bb: -1, wk: 2.5, air: 3, e2: 0.8, eye: 1, hy: -0.4, lean: -0.16, px: -3, ear: 2, cloth: 0.4 },
      { ax: -8.6, ay: 2.4, bx: 10.4, by: -1, wk: 0, air: 2, lean: 0.24, px: 0, eye: 1, mo: 1, e: 0.15, hx: 1, ear: -1.4, cloth: -0.8, tail: 1 },
      { ax: -8.6, ay: 2.8, bx: 10.4, by: 0.4, wk: 0, air: 1, lean: 0.22, px: 0.4, eye: 1, mo: 1, e: 0.55, hx: 1, ear: -2, cloth: -1, tail: 1.4 },
      { ax: -8.4, ay: 2.4, bx: 9.6, by: 1, wk: 0, air: 1, lean: 0.12, px: 0.2, e: 0.95, ear: -1, cloth: -0.4 },
      { ax: -8, ay: 2, bx: 8.6, by: 1, wk: 0.1, air: 1, lean: 0.04, eye: 3, ear: 0.6 },
      { ax: -8, ay: 1.6, wk: 0.5, air: 1, eye: 3, ear: 1 },
    ][i] as HPose),
  },
  // Lets the star roll over the dome to the other hand and back.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, q = Math.sin(k * Math.PI); return { roll: q * q * (3 - 2 * q), ax: -8, ay: 1.6 - q, ab: -1, bx: 7.8, by: 1 + 0.6 * q, wk: 0.5, tilt: -0.1 * Math.sin(k * TAU), air: Math.round(1 + 2 * q), ear: 1.6 * Math.sin(k * TAU), eye: q > 0.6 ? 3 : 0, t: i }; },
  },
  ult: (i) => { const up = [0, 0, 0.1, 0.8, 1, 1, 1, 1, 0.8, 0.3][i]; return { air: [0, 0, 1, 3, 4, 5, 5, 4, 3, 1][i], py: 0, ax: -8 - 0.4 * up, ay: 2.6 - 7.4 * up, ab: -1, bx: 7.8 - 1.2 * up, by: 2 - 10 * up, bb: up > 0.5 ? -1 : 1, wk: 0.6 + 2 * up, e2: up * 0.7 + 0.03 * i, orbit: 1 - 0.3 * (i < 3 ? i / 2 : 0) + 0.2 * up, ear: 2 * up * Math.sin(i * 1.1), hx: 0, hy: 0, lean: -0.06 * up }; },

  back: (c) => {
    const { g, M } = c, q = drop(c);
    system(c, false);
    // the lining shows behind the tip
    g.begin(0.8); for (let i = 1; i < 5; i++) g.limb(q[i][0] - 2.2, q[i][1] - 0.4, q[i + 1][0] - 1.4, q[i + 1][1] - 1.4, q[i][2] * 0.9, q[i + 1][2], M.lining, 0.8);
  },
  leg: () => true,
  torso: (c) => {
    const { g, p, M, N, look: L } = c, q = drop(c);
    g.begin(3.2); for (let i = 0; i < 5; i++) g.limb(q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], q[i][2], q[i + 1][2], M.robe, 0.9);
    // the front hem folds over: one bright line from collar to tip
    for (let i = 0; i < 4; i++) g.line(q[i][0] + q[i][2] * 0.5, q[i][1], q[i + 1][0] + q[i + 1][2] * 0.4, q[i + 1][1], { em: "#46d8f0", own: true }, i ? 1 : 2);
    if (L && L.rank >= 2) for (let u = 0; u < 1; u += 0.02) { const s = 5 - u * (L.rank > 2 ? 3.2 : 2.2), i = Math.min(4, Math.floor(s)), t = s - i, x = q[i][0] + (q[Math.min(5, i + 1)][0] - q[i][0]) * t, y = q[i][1] + (q[Math.min(5, i + 1)][1] - q[i][1]) * t, r = q[i][2] + (q[Math.min(5, i + 1)][2] - q[i][2]) * t; for (let d = -r; d <= r; d += 0.7) g.px(x + d * 0.7, y + d * 0.7, { own: true, em: alpha(L.cols[u < 0.2 ? 0 : u < 0.55 ? 1 : 2], 0.85 - u * 0.7) }); }
    // a star on the breast, a collar with three lights
    const bd = c.tp(1.4, 7); for (const [x, y, col] of [[0, 0, "#ffffff"], [1, 0, "#5af0ff"], [-1, 0, "#5af0ff"], [0, 1, "#5af0ff"], [0, -1, "#5af0ff"], [2, 0, "#8a6aff"], [-2, 0, "#8a6aff"], [0, 2, "#8a6aff"], [0, -2, "#8a6aff"]] as [number, number, string][]) g.px(bd[0] + x, bd[1] + y, { em: col });
    glow(c, bd[0], bd[1], 3, "#5af0ff", 0.4 + 0.12 * Math.sin(p.t), 6);
    g.begin(4.1); g.blob(N[0] + 0.4, N[1] + 1.2, 7, 2.6, M.lining); for (const k of [-3, 0.6, 4]) g.px(N[0] + k, N[1] + 2, { em: (k + p.t * 0.5) % 3 < 1.5 ? "#ffffff" : "#2a5ac8" });
  },
  sleeve: (c, side) => {
    // sleeves like fins: one wide sail from shoulder to wrist with a bright hem
    const { g, p, M } = c, s = side ? c.SB : c.SA, h = side ? c.HB : c.HA, k = side ? 1 : -1, dx = Math.sin(p.rot), dy = Math.cos(p.rot), f = p.cloth * 1.4, at = (q: Pt, x: number, y: number): Pt => [q[0] + k * x * dy + dx * y, q[1] + dy * y];
    const a = at(s, -1, -2.6), b = at(h, 0.6, -2.4), e: Pt = [at(h, -2.4, 7.6)[0] - f, at(h, -2.4, 7.6)[1]], d = at(s, 0, 6);
    for (const q of [[a, b, e], [a, e, d]]) if (Math.abs((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0])) > 2) g.slab(q, M.robe, 1.4);
    g.line(b[0] - k, b[1] + 1, e[0], e[1] - 1, { mat: M.lining, own: true }, 2);
  },
  farHand: (c) => { palm(c, 1); return true; },

  head: (c) => {
    const { g, p, M, H, look: L } = c, w = sway(c, 1), rk = L && L.rank >= 1 ? L.cols : null, lie = Math.abs(Math.sin(p.rot)), late = p.ear;
    // the feelers: long, thin, always a moment behind
    for (const s of [1, -1]) {
      g.begin(s > 0 ? 4.4 : 4.8); const pt = (x: number, y: number): Pt => c.hp(s * x * (s < 0 ? 1 - lie * 0.7 : 1) + (s > 0 ? 2 : -1), y < -9 ? -9 + (y + 9) * (1 - lie * 0.55) : y);
      const a = pt(4, -9), b = pt(7 - s * late * 0.6, -14), d = pt(13 - s * (late * 1.6 + w * 0.8), -16.4), e = pt(18.6 - s * (late * 2.6 + w * 1.8), -12 + Math.abs(late) * 0.8);
      g.limb(a[0], a[1], b[0], b[1], 1.4, 1.1, M.face); g.limb(b[0], b[1], d[0], d[1], 1.1, 0.9, M.face); g.limb(d[0], d[1], e[0], e[1], 0.9, 0.8, M.face);
      g.blob(e[0], e[1], 2.2, 2.2, M.lining); g.px(e[0] - 0.4, e[1] - 0.4, { em: "#ffffff" }); glow(c, e[0], e[1], 3, rk ? rk[1] : "#5af0ff", 0.5, 8);
    }
    // the dome, narrowing to a small chin
    g.begin(5); const dm = c.hp(-0.6, -2), ch = c.hp(1.8, 5); g.blob(ch[0], ch[1], 8.8, 6.6, M.face, p.tilt); g.blob(dm[0], dm[1], 13, 10.6, M.face, p.tilt);
    const mood = p.eye === 2 ? "pinch" : p.blink > 0.5 ? "shut" : p.eye === 3 ? "glad" : p.eye === 1 ? "fierce" : "open", tw = Math.floor(p.t / 2) % 3;
    const k = { k: "#170a34", v: rk ? rk[1] : "#6a3af0", w: "#ffffff", c: rk ? rk[0] : tw === 1 ? "#ffffff" : "#5af0ff", p: tw === 2 ? "#ffffff" : "#ff9ad8", m: "#4a3aa0", M: "#7a2a8a" } as Record<string, Ink>;
    art(c, H[0], H[1], EYES[mood][0], k, 8, 1, p.tilt); art(c, H[0], H[1], EYES[mood][1], k, -4, 1, p.tilt);
    if (p.eye === 1 || rk) for (const x of [-4, 8]) { const q = c.hp(x, 2); glow(c, q[0], q[1], 3, rk ? rk[1] : "#8a5aff", 0.3, 7); }
    art(c, H[0], H[1], p.mo > 0.4 ? ["mm", "MM", "mm"] : p.eye === 3 ? ["m..m", ".mm."] : ["mm"], k, -2, -8, p.tilt);
    // three marks on the brow, rising
    for (const [x, y, col] of [[1, -5, "#5a3af0"], [1, -7.4, "#8a6aff"], [1, -9.4, "#b8a0ff"]] as [number, number, string][]) { const q = c.hp(x, y); g.px(q[0], q[1], { em: rk ? rk[1] : col }); if (y > -7) g.px(q[0] + 1, q[1], { em: rk ? rk[1] : col }); }
  },
  nearHand: (c) => {
    const { g, p, HA, HB } = c;
    // the star hangs over the hand in front, the other hand keeps the balance
    const o = p.roll ?? 0, x = HB[0] + 1.6 + (HA[0] - HB[0] - 3.2) * o, y = HB[1] + (HA[1] - HB[1]) * o - 7 - p.wk * 1.4 - Math.round(Math.sin(p.t * 0.8)) - 22 * Math.sin(Math.PI * o);
    if (!(p.e > 0) && !p.off) orb(c, x, y, 2.6 + p.wk * 1.1);
    g.begin(6.4); palm(c, 0); return true;
  },
  front: (c) => {
    const { g, p, HB } = c; system(c, true);
    // pebbles let go of the ground while it gathers
    if (p.e2 > 0) for (let k = 0; k < 7; k++) { const x = -13 + k * 4.4 + rnd(k) * 2, u = (p.e2 * (0.6 + rnd(k * 3) * 0.6)) % 1; g.px(x, 4 - u * 13, { air: true, em: alpha(k % 2 ? "#b8c2d8" : "#a06aff", 1 - u * 0.7) }); if (k % 3 === 0) g.px(x + 1, 4 - u * 13, { air: true, em: alpha("#8a94c0", 1 - u * 0.7) }); }
    // the star thrown: it stretches as it goes and space ripples round it
    if (p.e > 0) { const x = Math.min(32, HB[0] + 4 + p.e * 14), y = HB[1] - 3 + p.e * 2; rings(c, x - 2, y, Math.PI, p.e * 0.8, GRAV, 3, 0.9, 12); orb(c, x, y, 3.8, 3 * (1 - p.e * 0.5)); }
  },
};

/** A slim hand with three fingers, palm up. */
function palm(c: Ctx, side: number) {
  const { g, M } = c, h = side ? c.HB : c.HA, k = side ? 1 : -1;
  g.blob(h[0], h[1], 1.9, 1.7, M.face); for (const [x, y] of [[4, -1.8], [4.4, 0], [3.4, 1.6]]) g.limb(h[0], h[1], h[0] + k * x, h[1] + y, 0.9, 0.7, M.face);
}
