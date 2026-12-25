// Bareknuckle, the berserker: the largest of the twelve. A red bull built like a wedge, shoulders and taped fists far too
// big for his short legs, a small head sunk between them: cream muzzle with a gold ring, one horn whole, one broken, a
// short mohawk that runs down into a mane. Champion's belt, laced boots, always leaning into the next punch.
import { type Hero, type Ctx, type HPose, type Pt, tones, band, chain, glow, flame, spark, alpha, TAU } from "./hero";
import { BULL as BULL0 } from "./hero_bull";
import { art, lock, sway, type Ink } from "./anime";
import { bend } from "./rig";

// The head: h hide, m muzzle, upper case lighter, g and n their shadows, b brow, N nostril, k line of the mouth, t fang.
const HEAD = [
  ".....hhhhhhhhhg.........",
  "....hHHHHhhhhhhg........",
  "...hHHHHHhhhhhhhg.......",
  "..bbbbhhhhhhhhbbbb......",
  "..hbbbbhhhhhhbbbbg......",
  "..hhhbbbbhhbbbbhgg......",
  "..hhhhhbbHhbbhhhgg......",
  "..hhhhhhhHHhhhhhgg......",
  "..hhhhhhhHHhhhhhgg......",
  "..ghhhhhHHHHhhhgg.......",
  "..gghhmmMMMMMmmmg.......",
  "...ghmMMMMMMMMMMMm......",
  "...gmMMMMMMMMMMMMMm.....",
  "...gmMNNMMMMMMNNMMm.....",
  "...gmMNNMMMMMMNNMMn.....",
  "...gmmMMMMMMMMMMMmn.....",
  "....gmmmmmmmmmmmmnn.....",
  "....gkkmmmmmmmmkkn......",
  ".....gtkkkkkkkkth.......",
  "......ghhhhhhhhg........",
  ".......gghhhhgg.........",
], OPEN = ["kkkmmmmmmmkk", ".ktKwwwKwtk.", ".ktKKKKKKtk.", "..kwwwwwwk..", "...hhhhhh..."];
/** His eyes by mood, near and far: small and burning under the shelf of the brow. */
const EYES: Record<string, string[][]> = {
  open: [["kkk..", "wwkkk", "wwrpk", "wwrrk"], ["..kk", "kkww", "wwrp", "wwrr"]], fierce: [["kk...", "kkkkk", "wwypk", ".wyy."], ["..kk", "kkkk", "kwyp", ".wyy"]], shut: [[".....", "kkkkk", "....."], ["....", "kkkk", "...."]],
  glad: [[".kkk.", "k...k", "....."], [".kk.", "k..k", "...."]], pinch: [["kkk..", "..kkk", "kkk.."], ["..kk", "kkk.", "..kk"]],
};

/** He punches from the hips: wb turns his chest, which brings the near shoulder forward and takes the far one back. */
function twist(c: Ctx) {
  const { p, B, f, SA, SB } = c, L = B.arm / 2, as = B.arm / 11, set = (to: Pt, x: number, y: number) => { to[0] = x; to[1] = y; };
  if (!p.wb) return;
  set(SA, SA[0] + f[0] * p.wb, SA[1] + f[1] * p.wb + Math.max(0, p.wb) * 0.3); set(SB, SB[0] - f[0] * p.wb * 0.5, SB[1] - f[1] * p.wb * 0.5);
  const a = bend(SA[0], SA[1], SA[0] + p.ax * as, SA[1] + p.ay * as, L, L, p.ab), b = bend(SB[0], SB[1], SB[0] + p.bx * as, SB[1] + p.by * as, L, L, p.bb);
  set(c.EA, a[0], a[1]); set(c.HA, a[2], a[3]); set(c.EB, b[0], b[1]); set(c.HB, b[2], b[3]);
}
/** A taped fist as big as his head: four knuckles, a thumb across, red wraps round the wrist. */
function fist(c: Ctx, side: number, hit: number) {
  const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA, l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1, d: Pt = [(h[0] - e[0]) / l, (h[1] - e[1]) / l];
  const at = (a: number, b: number): Pt => [h[0] + d[0] * a - d[1] * b, h[1] + d[1] * a + d[0] * b];
  const w0 = at(-7, 0), w1 = at(-3.8, 0); g.limb(w0[0], w0[1], w1[0], w1[1], 4.3, 4.7, M.wrap);
  const p0 = at(-1.4, 0), p1 = at(1.8, 0); g.limb(p0[0], p0[1], p1[0], p1[1], 5.6, 6, M.tape);
  // the turns of the tape, the gaps between the knuckles
  for (const a of [-3.4, -0.2, 3]) for (let b = -6; b <= 6; b += 0.7) { const q = at(a + b * 0.42, b); g.px(q[0], q[1], { em: "#9a7a8478", own: true }); }
  for (const b of [-3.6, 0, 3.6]) { const q = at(7 - Math.abs(b) * 0.24, b), r = at(5.6 - Math.abs(b) * 0.24, b + 1.6); g.px(q[0], q[1], { em: "#5a3448d0", own: true }); g.px(r[0], r[1], { em: "#e0506070", own: true }); }
  if (hit > 0) {
    const s = at(8, 0), x = Math.round(s[0]), y = Math.round(s[1]), r = Math.round(2 + hit * 3);
    spark(c, x, y, r, "#fff6c8", "#ff7a5a");
    for (let k = 0; k < 6; k++) { const a = k * (TAU / 6) + 0.4; g.px(x + Math.cos(a) * (r + 2), y + Math.sin(a) * (r + 2), { air: true, em: "#ffd25c" }); g.px(x + Math.cos(a) * (r + 3.4), y + Math.sin(a) * (r + 3.4), { air: true, em: alpha("#ff7a5a", 0.8) }); }
    glow(c, x, y, r + 2, "#ff7a5a", 0.7 * hit, 9);
  }
}

export const BULL: Hero = {
  ...BULL0,
  build: { leg: 15, torso: 20.4, hip: 6, chest: 9.8, arm: 22, armR: 3.9, legR: 3.4, hrx: 7, hry: 7, neck: 4.4, shW: 12.6, hipW: 4, stoop: 0.24, foot: 5.6, head: 1 },
  mats: (g) => {
    const m = BULL0.mats(g), muzzle = g.mat(tones("#e6b48a", "#5a2440", "#fff2d8", 0.75, 0.55)), hide = g.mat(tones("#b4462e", "#2c0a2e", "#ffc088", 0.8, 0.5)), trunks = g.mat(tones("#c8203a", "#2c0628", "#ff9a8a", 0.8, 0.5));
    return { ...m, hide, top: hide, arm: hide, hand: hide, shin: hide, hips: trunks, leg: trunks, trunks, muzzle, tape: g.mat(tones("#efe2cc", "#4a3458", "#ffffff", 0.66, 0.6)), wrap: g.mat(tones("#d8343a", "#3a0828", "#ffb08a", 0.8, 0.5)), boot: g.mat(tones("#443856", "#120a24", "#c8b8f0", 0.8, 0.5)), hair: g.mat(tones("#ea2c3a", "#4a0626", "#ffb890", 0.8, 0.6)) };
  },
  stance: { ax: 7, ay: 6.6, bx: 3.6, by: -1, fx: -8, gx: 6, py: 0.6, px: -2 },
  carry: (u) => ({ ax: 6 + 1.6 * Math.cos(u * TAU), ay: 7.4 + 0.6 * Math.sin(u * 2 * TAU), bx: 3.4 - 1.4 * Math.cos(u * TAU), by: -1 }),
  motion: {
    // on his toes like a boxer, the guard never drops
    idle: (i, p) => { const u = (i / 8) * TAU; return { py: 0.7 + 0.8 * Math.sin(u), px: -2 + 0.7 * Math.cos(u), ax: p.ax + 0.3 * Math.cos(u), ay: p.ay + 0.3 * Math.sin(u), bx: p.bx + 0.35 * Math.sin(u), by: p.by - 0.3 * Math.cos(u), hy: 0.3 * Math.sin(u - 0.8) }; },
    // every step lands: he drops into it and heaves himself out again
    run: (i, p) => { const s = Math.cos((i / 8) * 2 * TAU + 0.5); return { fx: p.fx * 1.35 - 2, gx: p.gx * 1.35 - 2, fy: p.fy * 1.35, gy: p.gy * 1.35, py: 0.8 + 1.8 * s, px: -1.5, lean: 0.2 + 0.05 * s, hx: 1.4, hy: 1 + 1.2 * Math.cos((i / 8) * 2 * TAU - 0.9), eye: 1 }; },
    stop: (i, p) => ({ fx: p.fx - 4, gx: p.gx + 2, px: p.px - 1, e2: 0.2 + i * 0.2 }),
    // the charge: horns first, fists behind him
    dash: (i, p) => ({ lean: 0.62, px: -5, hx: 5, hy: 6, tilt: 0.1, ax: -5.6, ay: 5 + (i % 2) * 0.6, bx: -6, by: 4 - (i % 2) * 0.6, fx: p.fx * 1.2 - 3, gx: p.gx * 1.2 - 3, e2: 0.3 + i * 0.2 }),
    victory: (i, p) => { const up = [0, 0.1, 0.7, 1, 1, 0.9, 0.7, 0.4][i]; return { ax: 6 - 8 * up - 5 * Math.sin(Math.PI * up), ay: 6 - 14.4 * up, ab: up > 0.4 ? -1 : 1, bx: 3 - up, by: 1 - 9.4 * up, fx: p.fx - 5, gx: p.gx + 2, px: -2 }; },
    // he lies on the ground further in, or horns and fists would leave the frame
    die: (i, p) => { const k = [0, 0, 0, 0.3, 0.7, 1, 1, 1, 1][i]; return { py: p.py + 10 * k, fy: p.fy - 10 * k, gy: p.gy - 8 * k, px: p.px + 11 * k, fx: p.fx - 3 + 11 * k, gx: p.gx + 11 * k, ax: -1 + 3 * k, ay: 4 - 3 * k, bx: 1 + 2 * k, by: 5 - 8 * k }; },
    hurt: (i, p) => ({ fx: -8, gx: 6, px: -2 + p.px, ax: p.ax + 3, ay: p.ay - 2 }),
  },
  // Jab with the lead fist, the whole body behind the cross, then an uppercut that lifts both feet off the floor.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { ax: 5.4, ay: 5.4, bx: 5.4, by: -1.6, bb: -1, e: 1, lean: 0.06, px: -3.4, py: 0.8, eye: 1, fx: -9, gx: 7, e2: 0.2, wb: -2 },
      { ax: 1.6, ay: 5.6, bx: 3, by: 1.4, lean: -0.06, px: -4, py: 1.6, eye: 1, e2: 0.5, wb: -3, fx: -9, gx: 6 },
      { ax: 10.4, ay: -1, ab: -1, bx: -1, by: 5.4, fl: 1.2, lean: 0.16, px: -5, py: 1.4, eye: 1, mo: 1, fx: -11, fa: 0.5, gx: 7, hx: -1, cloth: -1, tail: 2, e2: 0.7, wb: 13 },
      { ax: 9.6, ay: 0.6, ab: -1, bx: -0.6, by: 6.4, lean: 0.18, px: -3.6, py: 3, eye: 1, mo: 1, fx: -11, fa: 0.4, gx: 7, hx: -1, e2: 0.9, wb: 11 },
      { ax: 3, ay: 6.6, bx: 4.8, by: -8.6, bb: -1, e: 1.3, lean: -0.16, px: -1, py: -1.4, air: 3, eye: 1, mo: 1, fx: -8, fy: 1, fa: 0.8, gx: 5, gy: 3, ga: 0.7, hx: -2, hy: -0.6, tail: -2, e2: 0.3 },
      { ax: 3.6, ay: 6.4, bx: 4.6, by: -8.2, bb: -1, lean: -0.14, px: -1, py: -0.6, air: 1.6, eye: 1, fx: -8, fa: 0.5, gx: 5, gy: 1, ga: 0.4, hx: -2, hy: -0.4, e2: 0.6 },
      { ax: 6, ay: 6, bx: 4, by: -3, py: 2, lean: 0.04, px: -2, eye: 1 },
      { ax: 7, ay: 6.6, bx: 3.6, by: -1, py: 0.6, px: -2 },
    ][i] as HPose),
  },
  // Bangs his fists together and snorts.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.abs(Math.sin(k * TAU)); return { ax: 7 + s * 1.4, ay: 6.6 - s * 1.2, bx: 3.6 - s * 1.6, by: -1 + s * 3.4, fl: i === 2 || i === 6 ? 0.5 : 0, e2: k, py: 0.6 + s * 1.4, eye: 1, t: i }; },
  },

  // Tears both fists up and roars.
  ult: (i) => { const up = [0, 0, 0.2, 0.9, 1, 1, 1, 1, 0.8, 0.3][i]; return { e2: (i / 10) % 1, eye: 1, mo: up > 0.5 ? 1 : 0, ax: 6 - 8.6 * up - 5 * Math.sin(Math.PI * up), ay: 6 - 13 * up, ab: up > 0.4 ? -1 : 1, bx: 3 + 1.4 * up, by: 1 - 7.6 * up, fx: -8, gx: 6, px: -2 }; },

  back: (c) => {
    twist(c);
    const { p, M } = c, t0 = c.tp(-5.6, 1.4);
    const pts = chain(c, t0[0], t0[1], Math.PI * 0.9, 7, 2.3, 1.3, 0.9, () => M.hide, (a) => 0.2 + 0.26 * Math.sin(p.tail + a * 3));
    const e = pts[pts.length - 1]; c.g.blob(e[0], e[1], 2.6, 3, M.hair);
  },

  leg: (c, side) => {
    const { g, M, B } = c, hip = side ? c.LB : c.LA, knee = side ? c.KB : c.KA, a = side ? c.FB : c.FA, pitch = side ? c.p.ga : c.p.fa, tx = a[0] + Math.cos(pitch) * B.foot!, ty = a[1] + 0.2 + Math.sin(pitch) * B.foot!;
    g.limb(knee[0], knee[1], a[0], a[1] - 0.6, 2.8, 2.6, M.hide);
    g.limb(hip[0], hip[1], knee[0], knee[1] - 0.4, 4.6, 4.2, M.trunks, 0.9);
    g.line(hip[0] - 1, hip[1] + 1, knee[0] - 1, knee[1] + 2, { mat: M.tape, own: true }, 2);
    g.limb(knee[0] + (a[0] - knee[0]) * 0.55, knee[1] + (a[1] - knee[1]) * 0.55, a[0], a[1] - 0.4, 3.2, 3, M.boot, 0.9);
    g.limb(a[0] - 1.4, a[1] + 0.1, tx, ty, 2.4, 2, M.boot, 0.9);
    for (const t of [0.6, 0.85]) for (const k of [0, 1, 2]) g.px(knee[0] + (a[0] - knee[0]) * t + k + 0.6, knee[1] + (a[1] - knee[1]) * t + (k === 1 ? 1 : 0), { em: "#f0dfc0" });
    for (let k = -3; k <= B.foot! + 1; k++) g.px(a[0] + Math.cos(pitch) * k, a[1] + 1.6 + Math.sin(pitch) * k, { mat: M.sole });
    return true;
  },

  torso: (c) => {
    const { g, M, B } = c;
    // the back and the shoulders swell far over the hips
    g.blob(c.N[0] - 1, c.N[1] + 5, 14, 8.4, M.hide, c.p.lean + B.stoop!, 0.9);
    for (const a of [-3.6, 5.2]) { const q = c.tp(a, 13.4); g.blob(q[0], q[1], 5.4, 3.8, M.hide, c.p.lean + B.stoop! + a * 0.03, 0.9); }
    for (let b = 3.4; b < 13; b += 0.5) { const q = c.tp(1.6, b); g.px(q[0], q[1], { tone: -0.26, own: true }); }
    for (const b of [6, 8.6]) for (let a = -2.4; a <= 5.4; a += 0.5) { const q = c.tp(a, b); g.px(q[0], q[1], { tone: -0.2, own: true }); }
    g.begin(3.4); band(c, 2.4, M.gold, 2.1, 0.3);
    g.begin(3.7); const pl = c.tp(1.6, 2.4); g.blob(pl[0], pl[1], 3.6, 3.2, M.gold); g.rect(pl[0] - 1, pl[1] - 1, 2, 2, { em: "#e8343c" });
  },

  sleeve: (c, side) => {
    const { g, M } = c, s = side ? c.SB : c.SA, e = side ? c.EB : c.EA;
    g.blob(s[0], s[1] - 0.6, 6.4, 6.2, M.hide);
    g.blob((s[0] + e[0]) / 2, (s[1] + e[1]) / 2 + 0.6, 4.6, 4.4, M.hide);
  },

  farHand: (c) => { fist(c, 1, c.p.e); return true; },
  nearHand: (c) => { fist(c, 0, c.p.fl); return true; },

  head: (c) => {
    const { g, p, M, H } = c, w = sway(c, 0.6);
    // the mane behind the head, the broken horn: a splintered stump
    g.begin(4.2);
    for (const [x, y, dx, dy, r] of [[-3, -3, -8, -1, 3.6], [-4, 1, -10, 5, 3.6], [-2, 5, -7, 9, 3]]) lock(c, [[x, y], [x + dx * 0.5, y + dy * 0.4], [x + dx - w, y + dy]], r, M.hair, 0.8);
    lock(c, [[6, -7.4], [12, -9.4], [17, -11.4]], 3.3, M.horn, 2.4, 4.4);
    const st = c.hp(18.6, -11.8); for (const [x, y] of [[0, -2], [1, -1], [0, 1], [1, 2], [-1, 0]]) g.px(st[0] + x, st[1] + y, { mat: M.horn, make: true }); g.px(st[0], st[1], { em: "#7a4a50" }); g.px(st[0] - 1, st[1] + 1, { em: "#7a4a50" });
    for (const [s, z] of [[1, 4.8], [-1, 5]]) { g.begin(z); const a = c.hp(s * 8, -1.4), b = c.hp(s * 14.6, 1 + p.ear); g.limb(a[0], a[1], b[0], b[1], 2.3, 1, M.hide); }
    g.begin(5.4);
    const k = { h: [M.hide, 3], H: [M.hide, 4], g: [M.hide, 1], b: "#4a0c22", m: [M.muzzle, 3], M: [M.muzzle, 4], n: [M.muzzle, 1], N: "#4a1428", k: "#5a1c30", K: "#7a1026", t: "#ffffff", y: "#fff0a0", r: "#e0182c", p: "#2a0610", w: "#fff4d0", W: "#ffffff" } as Record<string, Ink>;
    art(c, H[0], H[1], HEAD, k, 9, 10, p.tilt);
    const mood = p.eye === 2 ? "pinch" : p.blink > 0.5 ? "shut" : p.eye === 3 ? "glad" : p.eye === 1 ? "fierce" : "open", L = c.look, ey = { ...k, k: "#2a0814", ...(L && L.rank >= 1 ? { y: L.cols[0], r: L.cols[1] } : {}) };
    art(c, H[0], H[1], EYES[mood][0], ey, 6, 5, p.tilt); art(c, H[0], H[1], EYES[mood][1], ey, -2, 5, p.tilt);
    if (p.mo > 0.4) art(c, H[0], H[1], OPEN, k, 5, -7, p.tilt);
    if (p.eye === 1 || (L && L.rank >= 1)) for (const x of [-3.4, 5]) { const q = c.hp(x, -2); glow(c, q[0], q[1], 2, L && L.rank ? L.cols[1] : "#ff7a2a", 0.4, 7); }
    // the ring in his nose
    art(c, H[0], H[1], [".Dood.", "DO..oD", "O....o", "Oo..oo", "DoOOod", ".DDDD."], { ...k, o: "#f0a828", O: "#fff0a0", d: "#a85a14", D: "#5a2414" }, 1, -4, p.tilt);
    lock(c, [[-7.6, -8.4], [-12, -9.4], [-15.8, -11.4], [-18.8, -14.8], [-19.4, -20]], 3.3, M.horn, 0.6, 6.3);
    for (const x of [-9, -11.4]) { const q = c.hp(x - 1.4, -9); for (let j = -2; j <= 2; j++) g.px(q[0] + (Math.abs(j) > 1 ? 1 : 0), q[1] + j, { em: "#8a5a5a90", own: true }); }
    g.begin(6); for (const [x, x1, y1] of [[4.4, 3, -16], [1, -3, -18], [-3, -10, -16.4]]) lock(c, [[x, -10.6], [(x + x1) / 2 + 0.6, y1 * 0.4 - 7], [x1 - w * 0.4, y1]], 3, M.hair, 0.7);
    // steam from his nostrils when the blood is up
    if (p.e2 > 0) for (let i = 0; i < 8; i++) { const u = (p.e2 + i * 0.17) % 1, n = c.hp(8 + u * 9, 4 - u * 4 + Math.sin(i * 2) * 1.6); g.rect(n[0], n[1], u < 0.6 ? 2 : 1, u < 0.6 ? 2 : 1, { air: true, em: u < 0.5 ? "#ffffffb0" : "#ffffff60" }); }
  },
  // Awakened: horns and fists on fire.
  wakeFront: (c) => {
    const { p, look } = c, L = look!, t = p.t * (TAU / 8) * 1.2;
    for (const [x, y] of [[-19, -18.4], [17.6, -12]]) { const q = c.hp(x, y); c.g.begin(8); flame(c, q[0], q[1], 2.2, t + x, L.cols, -0.12, 0.5); }
    for (const h of [c.HB, c.HA]) { c.g.begin(8); flame(c, h[0] - 1, h[1] - 4.4, 2.5, t + h[0], L.cols, -0.3, 0.5); flame(c, h[0] + 3.4, h[1] - 3.6, 1.8, t + h[0] + 2, L.cols, -0.25, 0); }
  },
};
