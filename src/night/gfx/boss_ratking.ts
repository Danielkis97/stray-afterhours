// Big Cheese, the Rat King, as a posed figure (see gfx/bossrig): a hulking rat in a royal robe with an ermine cape,
// a crown, a cheese breastplate and a sceptre topped with a wheel of cheese; a scarred, bandaged tail.
// Phase two: crown cracked and askew, cape in tatters, eyes blazing, teeth bared. Drawing only.
import type { Pix } from "./pixel";
import { Rig, bend } from "./rig";
import { FW, FH, FCX, FGY, blender, ease, rnd, hex2, type Figure, type Pose } from "./figure";

const BASE: Pose = {
  bob: 0, lean: 0, sq: 1, hx: 0, hy: 0, jaw: 0,
  lx: -16, ly: 0, rx: 15, ry: 0, // feet: near (screen left) and far, x and lift
  nx: -37, ny: -30, sa: -0.08, sg: 28, // near hand and the sceptre in it: angle from upright, grip height
  fx: 36, fy: -38, wheel: 0, wa: 0, // far hand, a cheese wheel held in it, its turn
  tw: 0, cw: 0, flare: 0, // tail wave, cape sway, cape flaring up
  glow: 0, hit: 0, dust: 0, blaze: 0, ct: 0, seed: 0,
};
const mix = blender(BASE);

const WIND_A: Pose = { fx: 36, fy: -100, wheel: 1, lean: -5, hx: -1, hy: -1, jaw: 1, rx: 19, cw: -1 };
const CAST: Pose = { nx: -22, ny: -92, sa: 0.12, sg: 30, fx: 40, fy: -60, hy: -3, hx: -1, jaw: 3, lean: -2, flare: 0.3 };
const THUMP: Pose = { nx: -30, ny: -46, sa: -0.03, sg: 46, bob: 3, lean: 3, hy: 2, jaw: 1 };
const CROUCH: Pose = { sq: 0.76, lx: -22, rx: 21, nx: -40, ny: -16, sa: -0.5, sg: 30, fx: 38, fy: -12, hy: 2, tw: 2 };
const AIR: Pose = { sq: 1.08, lx: -27, ly: 9, rx: 27, ry: 9, nx: -48, ny: -84, sa: -0.95, sg: 30, fx: 47, fy: -88, jaw: 4, flare: 1, hy: -2 };
const ROAR: Pose = { hy: -5, hx: -2, jaw: 5, nx: -46, ny: -72, sa: -0.5, sg: 32, fx: 46, fy: -76, lean: -3, flare: 0.8, blaze: 1, ct: 0.34 };

const ANIMS: Figure["anims"] = {
  idle: { n: 8, fps: 7, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2, b = Math.round(0.6 - 0.6 * Math.cos(p)); return { bob: b, tw: p, cw: Math.sin(p) * 0.6, fy: -38 + b, ny: -30 + b }; } },
  walk: { n: 8, fps: 9, loop: true, at: (i) => {
    const p = (i / 8) * Math.PI * 2, s = Math.sin(p);
    return { lx: -16 + 7 * Math.cos(p), ly: Math.max(0, -s) * 6, rx: 15 - 7 * Math.cos(p), ry: Math.max(0, s) * 6, bob: Math.round(1 + Math.cos(2 * p)), lean: 2, hx: s * 2, tw: p * 2, cw: -1 + s * 0.8, ny: -30 - (s > 0 ? 3 : 0), fy: -38 + s * 3, fx: 36 - s * 3 };
  } },
  // State 1, the wheel throw: a cheese wheel goes up over his head, then the arm comes down and it is gone.
  windA: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({ wheel: i > 0 ? 1 : 0 }, WIND_A, ease(i / 4)) : { ...WIND_A, wa: i * 0.8, fy: -100 - (i % 2), seed: i }) },
  relA: { n: 6, fps: 13, at: (i) => [
    { fx: 46, fy: -86, lean: 8, hx: 3, jaw: 3, rx: 22, cw: 2 }, { fx: 52, fy: -60, lean: 9, hx: 3, jaw: 3, rx: 22, cw: 2 }, { fx: 48, fy: -44, lean: 7, hx: 2, jaw: 2, rx: 20, cw: 1 },
    { fx: 42, fy: -38, lean: 4 }, mix({ lean: 4 }, {}, 0.5), mix({ lean: 4 }, {}, 0.85) ][i] },
  // State 2, the slams: the sceptre goes up and glows green while he chants; then it thumps the ground.
  windB: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, { ...CAST, glow: 0.7 }, ease(i / 4)) : { ...CAST, glow: i % 2 ? 1 : 0.8, ny: -92 - (i % 2), seed: i }) },
  relB: { n: 7, fps: 13, at: (i) => [
    { ...mix(CAST, THUMP, 0.5), glow: 1 }, { ...THUMP, hit: 1, glow: 1, seed: 1 }, { ...THUMP, hit: 0.7, glow: 0.8, bob: 4, seed: 2 }, { ...THUMP, hit: 0.4, glow: 0.5, seed: 3 },
    { ...THUMP, hit: 0.15, glow: 0.3, seed: 4 }, THUMP, mix(THUMP, {}, 0.6) ][i] },
  // State 3, the belly flop: he crouches, flies up spread-eagled and comes down flat.
  crouch: { n: 5, fps: 12, hold: 3, at: (i) => (i < 3 ? mix({}, CROUCH, ease(i / 2)) : { ...CROUCH, sq: 0.76 - (i % 2) * 0.02, seed: i }) },
  air: { n: 4, fps: 10, loop: true, at: (i) => ({ ...AIR, ly: 9 + (i % 2) * 2, ry: 11 - (i % 2) * 2, fy: -88 + (i % 2) * 3, ny: -84 - (i % 2) * 3, tw: i * 1.5, seed: i }) },
  land: { n: 6, fps: 12, at: (i) => ([
    { sq: 0.68, lx: -24, rx: 23, nx: -44, ny: -20, sa: -0.7, fx: 42, fy: -16, hy: 3, dust: 1, jaw: 2 }, { sq: 0.76, lx: -23, rx: 22, nx: -42, ny: -24, sa: -0.5, fx: 40, fy: -22, hy: 2, dust: 0.65, seed: 1 },
    { sq: 0.88, lx: -20, rx: 19, dust: 0.35, seed: 2 }, { sq: 1.05, dust: 0.1, seed: 3 }, { sq: 1.01 }, {} ] as Pose[])[i] },
  // The phase change: he hunches, the crown slips, he rears up and screams.
  shift: { n: 10, fps: 8, hold: 8, at: (i) => [
    { bob: 3, hy: 4, lean: 2 }, { bob: 5, hy: 5, lean: 3, sq: 0.92 }, { bob: 5, hy: 6, lean: 3, sq: 0.9, ct: 0.1 }, { bob: 1, hy: 0, ct: 0.2, jaw: 2, blaze: 0.4 },
    { ...mix({}, ROAR, 0.6), ct: 0.3, blaze: 0.7 }, ROAR, { ...ROAR, hy: -6 }, { ...ROAR, jaw: 6 }, { ...ROAR, seed: 1 }, { ...ROAR, hy: -6, jaw: 6, seed: 2 } ][i] },
};

function paint(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX; g.oy = FGY;
  const FUR = g.mat(["#17131f", "#262030", "#3a3246", "#52485e", "#6e6478", "#8e8496", "#b4acb8"]);
  const BELLY = g.mat(["#4a3c40", "#6c5a58", "#907c74", "#b29e92", "#d0c0b0", "#e8dccc", "#faf4e8"]);
  const PINK = g.mat(["#4a1c30", "#742c42", "#a04658", "#c86a78", "#e4909a", "#f6b8bc", "#ffe0dc"], 1);
  const CAPE = g.mat(["#2a0612", "#460a1c", "#6a1228", "#901c34", "#b42e42", "#d4505a", "#f08a84"]);
  const ERM = g.mat(["#4a4a60", "#6e6e86", "#9494aa", "#b8b8c8", "#d6d6e0", "#ecece8", "#fffef6"]);
  const GOLD = g.mat(["#3a1e10", "#6a3a14", "#9a5e18", "#c88a22", "#e8b83a", "#f8dc6c", "#fff6b8"], 2.5);
  const CHEESE = g.mat(["#5a2e08", "#8a4c0c", "#b87412", "#e09c1c", "#f8c436", "#ffe070", "#fff6b8"]);
  const DARK = g.mat(["#06070d", "#0c0e17", "#151825", "#202536", "#30374e", "#49536f", "#7a86a6"], 1.5);
  const WOOD = g.mat(["#1e100c", "#321a10", "#4a2814", "#663a1c", "#845028", "#a26c3a", "#c49058"]);
  const bob = P.bob, lean = P.lean, sq = P.sq;
  const ry = 27 * sq, rx = 28 * (1 + (1 - sq) * 0.6), cy = -10 - ry + bob, top = cy - ry, cx = lean * 0.5;
  const nS = [-23 + lean, top + 15], fS = [23 + lean, top + 15];
  const H = [10 + lean * 1.2 + P.hx, top - 6 + P.hy]; // the head sits low and forward: no neck, all menace
  const nH = bend(nS[0], nS[1], P.nx, P.ny, 19, 19, 1), fH = bend(fS[0], fS[1], P.fx, P.fy, 19, 19, P.fy < fS[1] - 10 ? -1 : 1);
  const inBody = (x: number, y: number) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 < 1;
  const fleck = (x0: number, y0: number, x1: number, y1: number) => { for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) { const k = (((x * 7 + y * 3) % 11) + 11) % 11; if (k === 0) g.px(x, y, { tone: 0.08 }); else if (k === 5) g.px(x, y, { tone: -0.07 }); } };

  const wheel = (wx: number, wy: number, r: number, a: number, z: number) => {
    g.begin(z);
    g.blob(wx, wy, r, r, CHEESE, 0, 0.5);
    for (let k = 0; k < 40; k++) { const t = (k / 40) * Math.PI * 2; g.px(wx + Math.cos(t) * (r - 1.2), wy + Math.sin(t) * (r - 1.2), { tone: -0.2 }); }
    for (let k = 0; k < 4; k++) { const t = a + (k * Math.PI) / 2, d = r * 0.5; g.disc(wx + Math.cos(t) * d, wy + Math.sin(t) * d, k % 2 ? 1.6 : 1.1, { tone: -0.32 }); }
    g.disc(wx, wy, 1.1, { tone: -0.3 }); g.px(wx - r * 0.45, wy - r * 0.5, { tone: 0.2 }); g.px(wx - r * 0.45 + 1, wy - r * 0.5, { tone: 0.2 });
  };
  const hand = (x: number, y: number, z: number, dir: number) => {
    g.begin(z);
    g.blob(x, y, 5.6, 5.2, PINK);
    for (let k = -1; k <= 1; k++) g.line(x + dir * 4, y + k * 3, x + dir * 8, y + k * 3 + 1, { mat: ERM, make: true });
  };
  const arm = (S: number[], J: number[], z: number) => {
    g.begin(z);
    g.limb(S[0], S[1], J[0], J[1], 8, 7, FUR);
    g.limb(J[0], J[1], J[2], J[3], 6.8, 5.4, FUR);
    const dx = J[2] - J[0], dy = J[3] - J[1], l = Math.hypot(dx, dy) || 1, qx = -dy / l, qy = dx / l, c0 = [J[2] - (dx / l) * 6, J[3] - (dy / l) * 6];
    g.line(c0[0] - qx * 6, c0[1] - qy * 6, c0[0] + qx * 6, c0[1] + qy * 6, { mat: GOLD }, 2); // bracelet
    // the mantle lies over the shoulder
    g.begin(z + 0.2);
    g.blob(S[0], S[1] + 1, 10.6, 9.4, CAPE);
    g.limb(S[0] - 8, S[1] + 8, S[0] + 8, S[1] + 8, 2.8, 2.8, ERM); g.px(S[0] - 3, S[1] + 8, { mat: DARK }); g.px(S[0] + 4, S[1] + 9, { mat: DARK });
  };
  const foot = (fx: number, lift: number, z: number) => {
    g.begin(z);
    g.limb(fx - 1, -3.8 - lift, fx + 9, -3.4 - lift, 3.8, 3, PINK);
    for (const [tx2, ty2] of [[11.5, -5.6], [13, -3.4], [11.5, -1.6]]) { g.blob(fx + tx2, ty2 - lift, 1.9, 1.5, PINK); g.px(fx + tx2 + 2, ty2 - lift, { mat: ERM, make: true }); }
  };

  // ---- back to front. The mantle hangs behind him in heavy folds with an ermine hem; in tatters in phase two.
  // It flares when he leaps or roars.
  g.begin(1);
  const hem: number[][] = [];
  for (let k = 0; k < 9; k++) {
    const u = k / 8 - 0.5, torn = rage ? [0, 9, 3, 13, 0, 7, 16, 2, 10][k] : 0;
    const bx = cx + u * (90 + P.flare * 34) + P.cw * 2.5 * (0.6 + Math.abs(u)), by = -5 - torn - P.flare * (16 + Math.abs(u) * 44);
    g.limb(cx + u * 46, top + 12, bx, by - 3, 6.2, rage ? 4 : 7, CAPE);
    hem.push([bx, by, torn]);
  }
  g.begin(1.2);
  for (let k = 0; k < 8; k++) {
    if (rage && (hem[k][2] > 6 || hem[k + 1][2] > 6)) continue;
    g.limb(hem[k][0], hem[k][1], hem[k + 1][0], hem[k + 1][1], 3.6, 3.6, ERM);
    const mx = (hem[k][0] + hem[k + 1][0]) / 2, my = (hem[k][1] + hem[k + 1][1]) / 2;
    g.px(mx, my, { mat: DARK }); g.px(mx, my + 1, { mat: DARK }); g.px(mx - 4, my - 1, { mat: DARK });
  }
  // Tail: thick, ringed, bandaged, always moving.
  g.begin(1.5);
  let tx = -28 + cx, ty = -9 + bob * 0.5, th = Math.PI * 1.0;
  for (let i = 0; i < 16; i++) {
    const a = i / 16, r0 = 5 - a * 3.2, nxp = tx + Math.cos(th) * 4.8, nyp = ty + Math.sin(th) * 4.8;
    g.limb(tx, ty, nxp, nyp, r0, r0 - 0.2, i === 7 || i === 8 ? ERM : PINK);
    if (i % 2 === 0 && i !== 8) g.px(tx, ty - r0 + 1, { tone: -0.18 });
    tx = nxp; ty = nyp; th += 0.12 + Math.sin(P.tw + a * 4.5) * 0.2 * (0.4 + a) + P.flare * 0.05;
  }
  // Far arm (and a wheel held up in it), far leg.
  arm(fS, fH, 2);
  if (P.wheel > 0.5) wheel(fH[2] + 2, fH[3] - 12, 11, P.wa, 2.5);
  hand(fH[2], fH[3], 2.8, 1);
  g.begin(3); g.blob(13 + cx * 0.5, -12 + bob * 0.5, 11.5, 10.5, FUR); fleck(1, -23, 25, -2);
  foot(P.rx, P.ry, 3.4);
  // Body: a heavy pear. The mantle comes round both sides with an ermine edge; the pale belly shows between.
  g.begin(5);
  g.blob(cx, cy, rx, ry, FUR, 0, 0.9);
  for (let y = Math.floor(top); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    if (!inBody(x, y)) continue;
    const d = Math.abs(x - (cx + 3)), open = 11 + (y - top) * 0.15;
    if (d > open + 5) { g.px(x, y, { mat: CAPE }); if (Math.round(d - open) === 11 || Math.round(d - open) === 17) g.px(x, y, { tone: -0.12 }); }
    else if (d > open) { g.px(x, y, { mat: ERM }); if (Math.round(d - open) === 3 && (((y + (x > cx ? 3 : 0)) % 7) + 7) % 7 < 2) g.px(x, y, { mat: DARK }); }
    else { g.px(x, y, { mat: BELLY }); const k = (((x * 5 + y * 3) % 13) + 13) % 13; if (k === 0) g.px(x, y, { tone: -0.07 }); }
  }
  // a gold chain with a wedge of cheese on it
  const mx = cx + 3, my = cy + 6 * sq;
  g.line(cx - 9, top + 24, mx - 2, my - 6, { mat: GOLD }, 2); g.line(cx + 15, top + 24, mx + 3, my - 6, { mat: GOLD }, 2);
  g.begin(5.8);
  g.slab([[mx - 9, my - 7], [mx + 10, my - 3], [mx - 5, my + 9]], CHEESE, 1.8);
  g.disc(mx - 3, my - 1, 1.4, { tone: -0.32 }); g.px(mx + 3, my - 2, { tone: -0.32 }); g.px(mx - 4, my + 4, { tone: -0.28 });
  // Near haunch and foot.
  g.begin(6); g.blob(-13 + cx * 0.5, -12 + bob * 0.5, 12, 11, FUR); fleck(-26, -24, -1, -2);
  foot(P.lx, P.ly, 6.4);
  // Ermine collar: a thick roll from shoulder to shoulder, dipping under the chin.
  g.begin(6.6);
  for (let k = 0; k < 9; k++) {
    const u = k / 8 - 0.5, ex = cx + lean * 0.5 + u * 58, ey = top + 12 + (1 - (2 * u) ** 2) * 9;
    g.blob(ex, ey, 7, 6, ERM);
    if (k % 2) { g.px(ex, ey + 1, { mat: DARK }); g.px(ex, ey + 2, { mat: DARK }); } else g.px(ex - 2, ey - 1, { mat: DARK });
  }
  // Head: far ear, jaw, skull and a long snout, near ear.
  const X = H[0], Y = H[1];
  g.begin(7);
  g.blob(X + 11, Y - 14, 8.6, 9, FUR); g.blob(X + 11.5, Y - 13.5, 5.6, 6, PINK);
  g.begin(7.6);
  g.limb(X + 9, Y + 10 + P.jaw * 0.8, X + 24, Y + 11 + P.jaw * 1.7, 5.4, 3.6, BELLY);
  if (P.jaw >= 1) { g.begin(7.7); for (let j = 0; j < Math.round(P.jaw) + 1; j++) g.rect(X + 11, Y + 9 + j, 14, 1, { em: "#2a0812", make: true, mat: DARK }); g.rect(X + 13, Y + 10 + Math.round(P.jaw), 8, 1, { em: "#d0485c" }); }
  g.begin(8);
  g.blob(X, Y, 17, 15, FUR);
  g.limb(X + 9, Y + 2, X + 28, Y + 5.5, 10, 5.6, FUR);
  g.blob(X + 27, Y + 7.5, 5.2, 4.2, BELLY);
  fleck(X - 17, Y - 15, X + 24, Y + 14);
  g.blob(X - 3, Y + 12, 4.4, 3.6, FUR); g.blob(X + 3, Y + 14, 3.2, 2.8, FUR); // cheek tufts
  if (P.jaw < 1) g.line(X + 13, Y + 10, X + 27, Y + 11, { tone: -0.4 });
  g.line(X + 14, Y - 3, X + 24, Y + 1, { mat: PINK }); g.px(X + 17, Y - 3, { mat: PINK }); g.px(X + 21, Y + 1, { mat: PINK }); // scar over the snout
  // incisors
  g.begin(8.3);
  g.rect(X + 23, Y + 11, 3, 5 + (rage ? 1 : 0), { mat: ERM, make: true }); g.rect(X + 27, Y + 11, 3, 5 + (rage ? 1 : 0), { mat: ERM, make: true });
  if (rage) for (let k = 0; k < 3; k++) g.rect(X + 12 + k * 3, Y + 10, 1, 2, { mat: ERM, make: true });
  g.begin(8.5);
  g.blob(X + 32, Y + 4.5, 3.6, 3.2, PINK); g.px(X + 31, Y + 3, { tone: 0.3 });
  // eye and brow
  const ex = X + 8, ey = Y - 4, bl = Math.max(P.blaze, rage ? 0.6 : 0);
  // a round, glossy rat's eye set pixel by pixel (owner 17.11.: faces built from shapes never read)
  g.stamp(ex - 1, ey - 1, [".ooooo.", "oWhrrro", "ohrrRro", "orrRRRo", ".orrRo.", "..ooo.."], {
    o: { em: "#140810" }, W: { em: "#ffffff" }, h: { em: bl > 0 ? "#fff6c0" : "#ff8a80" }, r: { em: bl > 0 ? "#ffe060" : "#d02a2a" }, R: { em: bl > 0 ? "#ff6a20" : "#5a0810" } });
  g.line(ex - 4, ey - 4, ex + 8, ey - 1 + (rage ? 1 : 0), { em: "#1c1626" }, 2);
  if (bl > 0) {
    for (let k = 0; k < 6; k++) g.px(ex + 1 - k * 1.4 + rnd(P.seed + k) * 2, ey - 2 - k * 1.6, { em: (k < 2 ? "#ffe060" : "#ff6a20") + hex2(220 - k * 32), air: true });
    g.lights.push({ x: ex + 4, y: ey, z: 18, c: "#ff5a20", p: 0.6 * bl, r: 44 });
  }
  for (const [dx, dy] of [[13, -6], [14, 0], [12, 6]]) for (let k = 2; k < 13; k++) g.px(X + 27 + (dx * k) / 12, Y + 8 + (dy * k) / 12, { em: "#e8e4f0" + hex2(150 - k * 7), air: true });
  // near ear, with a notch torn out of it
  g.begin(8.6);
  g.blob(X - 14, Y - 8, 11, 11.4, FUR); g.blob(X - 13.5, Y - 7.5, 7.4, 7.8, PINK);
  g.rect(X - 24, Y - 15, 3, 2, { mat: FUR, tone: -0.3 });
  // The crown sits on his skull: an ermine band, a gold ring with jewels, five points, red velvet inside.
  // Cracked, a point gone and slipping in phase two.
  const ct = P.ct, rot = -0.1 + ct, co = Math.cos(rot), si = Math.sin(rot), ccx = X - 1 + ct * 12, ccy = Y - 13 + ct * 8;
  const R = (x: number, y: number) => [ccx + x * co - y * si, ccy + x * si + y * co];
  g.begin(9);
  const v0 = R(0, -10); g.blob(v0[0], v0[1], 11, 7, CAPE, rot);
  g.begin(9.2);
  g.slab([R(-12, -9), R(12, -9), R(12.5, -2), R(-12.5, -2)], GOLD, 1.4);
  for (const [px, hgt] of [[-10, 7], [-5, 9], [0, 12], [5, 9], [10, 7]]) {
    if (rage && px === 10) continue;
    g.slab([R(px - 3, -9), R(px, -9 - hgt), R(px + 3, -9)], GOLD, 1.1);
    const t0 = R(px, -10 - hgt); g.blob(t0[0], t0[1], 2, 2, GOLD);
    if (px === 0) { g.rect(t0[0] - 1, t0[1] - 1, 2, 2, { em: "#ff3a5a" }); g.px(t0[0] - 1, t0[1] - 1, { em: "#ffc0c8" }); }
  }
  for (const [px, c0, c1] of [[-8, "#3ad0ee", "#eaffff"], [0, "#ff3a5a", "#ffc0c8"], [8, "#6ae06a", "#e0ffe0"]] as const) { const j = R(px, -5.5); g.rect(j[0] - 1, j[1] - 1, 3, 3, { em: c0 }); g.px(j[0] - 1, j[1] - 1, { em: c1 }); }
  if (rage) { let q = R(4, -9); for (let k = 0; k < 6; k++) { const n2 = R(4 + (k % 2 ? 1.5 : -1), -9 + k * 1.3); g.line(q[0], q[1], n2[0], n2[1], { tone: -0.5 }); q = n2; } }
  g.begin(9.4);
  const e0 = R(-12.5, 0), e1 = R(12.5, 0);
  g.limb(e0[0], e0[1], e1[0], e1[1], 3.4, 3.4, ERM);
  for (const px of [-9, -3, 3, 9]) { const d0 = R(px, 0); g.px(d0[0], d0[1], { mat: DARK }); g.px(d0[0], d0[1] + 1, { mat: DARK }); }
  // Near arm, the sceptre with its wedge of cheese, the hand round it.
  arm(nS, nH, 10);
  const u = [Math.sin(P.sa), -Math.cos(P.sa)], q = [-u[1], u[0]], hx = nH[2], hy = nH[3], LEN = 56;
  const butt = [hx - u[0] * P.sg, hy - u[1] * P.sg], tip = [hx + u[0] * (LEN - P.sg), hy + u[1] * (LEN - P.sg)];
  const at = (t: number, s: number) => [tip[0] + u[0] * t + q[0] * s, tip[1] + u[1] * t + q[1] * s];
  g.begin(11);
  g.limb(butt[0], butt[1], tip[0], tip[1], 2.2, 2.2, WOOD);
  for (const t of [0.12, 0.5, 0.9]) { const c = [butt[0] + (tip[0] - butt[0]) * t, butt[1] + (tip[1] - butt[1]) * t]; g.limb(c[0] - u[0] * 1.5, c[1] - u[1] * 1.5, c[0] + u[0] * 1.5, c[1] + u[1] * 1.5, 3, 3, GOLD); }
  g.blob(butt[0], butt[1], 3, 3, GOLD);
  const cup0 = at(1, -6), cup1 = at(1, 6);
  g.limb(cup0[0], cup0[1], cup1[0], cup1[1], 2.6, 2.6, GOLD);
  g.begin(11.4);
  g.slab([at(3, -11), at(3, 11), at(19, 8)], CHEESE, 2);
  for (const [t, s, r0] of [[7, -3, 1.6], [9, 5, 1.3], [14, 6, 1.1], [6, 2, 0.8]]) { const h0 = at(t, s); g.disc(h0[0], h0[1], r0, { tone: -0.34 }); }
  const wc = at(9, 2);
  if (P.glow > 0) {
    // The cheese goes sour: a green glow, fumes rising, and its light across him.
    const al = hex2(P.glow * 150);
    g.disc(wc[0], wc[1], 11, { em: "#9af03a" + al });
    for (let k = 0; k < 12; k++) { const a = rnd(k * 3 + P.seed) * Math.PI * 2, d = 11 + rnd(k + P.seed * 5) * 9 * P.glow; g.px(wc[0] + Math.cos(a) * d, wc[1] + Math.sin(a) * d - rnd(k * 7 + P.seed) * 6, { em: (k % 3 ? "#8ad83a" : "#e8ffb0") + hex2(200 - d * 6), air: true }); }
    for (let k = 0; k < 3; k++) for (let j = 0; j < 9; j++) g.px(wc[0] - 6 + k * 6 + Math.sin(j * 0.9 + P.seed + k) * 2, wc[1] - 12 - j * 2, { em: "#8ad83a" + hex2(120 - j * 12), air: true });
    g.lights.push({ x: wc[0], y: wc[1], z: 20, c: "#8ad83a", p: 0.9 * P.glow, r: 84 });
  }
  if (P.hit > 0) {
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI * (0.08 + 0.84 * (k / 9)), l0 = 4 + (1 - P.hit) * 10, l1 = l0 + 5 + P.hit * 9 * (k % 2 ? 0.6 : 1);
      g.line(butt[0] + Math.cos(a) * l0 * 1.6, butt[1] - 1 + Math.sin(a) * l0 * 0.7, butt[0] + Math.cos(a) * l1 * 1.6, butt[1] - 1 + Math.sin(a) * l1 * 0.7, { em: k % 2 ? "#8ad83a" : "#f0ffd0", make: true, mat: GOLD });
    }
    g.lights.push({ x: butt[0], y: butt[1] - 4, z: 14, c: "#9af03a", p: 1.1 * P.hit, r: 90 });
  }
  hand(hx, hy, 12, -1);
  if (P.dust > 0) {
    // He lands: dust and grit thrown out to both sides.
    for (let k = 0; k < 16; k++) {
      const side = k % 2 ? 1 : -1, d = 26 + (1 - P.dust) * 30 + rnd(k + P.seed * 3) * 22, hgt = rnd(k * 5 + P.seed) * 16 * P.dust + 1, r0 = 1 + rnd(k * 9) * 2.4 * P.dust;
      g.disc(side * d, -hgt, r0, { em: (k % 3 ? "#b8b0a8" : "#e8e0d4") + hex2(Math.min(128, 120 * P.dust + 40)), air: true });
    }
    for (let k = 0; k < 8; k++) { const side = k % 2 ? 1 : -1, d = 34 + (1 - P.dust) * 26 + k * 3; g.line(side * d, -1, side * (d + 8 * P.dust), -1 - (k % 3), { em: "#f4eee080", air: true }); }
  }
  const out = g.render(rage ? "#ff4a3a" : "#7a8cff", rage ? 0.5 : 0.38);
  out.outline("#120e1c");
  return out;
}

// What his moves throw, over the rendered figure (it stands exactly where paint() puts it): the sour green glow of the
// sceptre, the shock where it strikes, the dust of the belly flop, the fire in his eye.
function fx(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX; g.oy = FGY;
  const GOLD = g.mat(["#3a1e10", "#6a3a14", "#9a5e18", "#c88a22", "#e8b83a", "#f8dc6c", "#fff6b8"], 2.5);
  const ry = 27 * P.sq, top = -10 - 2 * ry + P.bob, nH = bend(-23 + P.lean, top + 15, P.nx, P.ny, 19, 19, 1);
  const u = [Math.sin(P.sa), -Math.cos(P.sa)], LEN = 56, butt = [nH[2] - u[0] * P.sg, nH[3] - u[1] * P.sg], wc = [butt[0] + u[0] * (LEN + 9), butt[1] + u[1] * (LEN + 9)];
  if (P.glow > 0) {
    g.disc(wc[0], wc[1], 13, { em: "#9af03a" + hex2(P.glow * 120), air: true });
    g.disc(wc[0], wc[1], 8, { em: "#e8ffb0" + hex2(P.glow * 110), air: true });
    for (let k = 0; k < 18; k++) { const a = rnd(k * 3 + P.seed) * Math.PI * 2, d = 12 + rnd(k + P.seed * 5) * 12 * P.glow; g.rect(wc[0] + Math.cos(a) * d, wc[1] + Math.sin(a) * d - rnd(k * 7 + P.seed) * 6, k % 4 ? 1 : 2, k % 4 ? 1 : 2, { em: (k % 3 ? "#8ad83a" : "#e8ffb0") + hex2(230 - d * 5), air: true }); }
    for (let k = 0; k < 3; k++) for (let j = 0; j < 10; j++) g.rect(wc[0] - 6 + k * 6 + Math.sin(j * 0.9 + P.seed + k) * 2, wc[1] - 13 - j * 2, 2, 2, { em: "#8ad83a" + hex2(150 - j * 14), air: true });
  }
  if (P.hit > 0) for (let k = 0; k < 12; k++) {
    const a = -Math.PI * (0.06 + 0.88 * (k / 11)), l0 = 4 + (1 - P.hit) * 12, l1 = l0 + 6 + P.hit * 11 * (k % 2 ? 0.6 : 1);
    g.line(butt[0] + Math.cos(a) * l0 * 1.6, butt[1] - 1 + Math.sin(a) * l0 * 0.7, butt[0] + Math.cos(a) * l1 * 1.6, butt[1] - 1 + Math.sin(a) * l1 * 0.7, { em: k % 2 ? "#8ad83a" : "#f0ffd0", make: true, mat: GOLD }, 2);
  }
  const bl = Math.max(P.blaze, rage ? 0.6 : 0);
  if (bl > 0) {
    const ex = 10 + P.lean * 1.2 + P.hx + 9, ey = top - 6 + P.hy - 5;
    for (let k = 0; k < 8; k++) g.rect(ex - k * 1.8 + rnd(P.seed + k) * 2, ey - 2 - k * 1.5, k < 4 ? 2 : 1, 1, { em: (k < 3 ? "#ffe060" : "#ff6a20") + hex2((240 - k * 26) * Math.min(1, bl + 0.3)), air: true });
  }
  if (P.dust > 0) {
    for (let k = 0; k < 22; k++) {
      const side = k % 2 ? 1 : -1, d = 26 + (1 - P.dust) * 30 + rnd(k + P.seed * 3) * 24, hgt = rnd(k * 5 + P.seed) * 18 * P.dust + 1;
      g.disc(side * d, -hgt, 1.2 + rnd(k * 9) * 2.8 * P.dust, { em: (k % 3 ? "#b8b0a8" : "#e8e0d4") + hex2(Math.min(170, 150 * P.dust + 50)), air: true });
    }
    for (let k = 0; k < 8; k++) { const side = k % 2 ? 1 : -1, d = 34 + (1 - P.dust) * 26 + k * 3; g.line(side * d, -1, side * (d + 8 * P.dust), -1 - (k % 3), { em: "#f4eee0a0", air: true }); }
  }
  return g.render("#8ad83a", 0.2);
}

export const RATKING: Figure = { base: BASE, anims: ANIMS, paint, fx, scheme: "states", rage: { ct: 0.34, blaze: 0.6 } };
