// Chairman Fatcat as a posed figure (see gfx/bossrig): a vast ginger tom in a pinstripe suit and top hat, gold watch
// chain, cigar, a cane and a golden gun, money bags at his hips. Phase two: the jacket is off, sleeves rolled over
// white shirt and braces, a tommy gun in both paws, the cigar burning red. Drawing only.
import type { Pix } from "./pixel";
import { Rig, bend } from "./rig";
import { FW, FH, FCX, FGY, blender, ease, rnd, hex2, seen, type Figure, type Pose } from "./figure";

const BASE: Pose = {
  bob: 0, lean: 0, hx: 0, hy: 0, jaw: 0,
  lx: -15, ly: 0, rx: 15, ry: 0,
  nx: -42, ny: -36, ca: -0.06, cg: 34, spin: -1, // phase one, near paw: the cane, or twirling it overhead
  fx: 40, fy: -58, ga: -1.1, gun: 1, // far paw and the golden gun in it
  tx: -12, ty: -38, ta: -0.42, two: 1, // phase two: the tommy gun (pivot, angle) and whether the far paw is on it
  rc: 0, mg: 0, fl: 0, toss: 0, kind: 0, // recoil, muzzle glint, flash; a handful thrown up (0 notes, 1 coins)
  tw: 0, puff: 0, jk: 1, rush: 0, seed: 0,
};
const mix = blender(BASE, ["two", "gun", "kind", "spin"]);

const TWIRL: Pose = { nx: -10, ny: -94, cg: 25, hy: 1, jaw: 1, two: 0, tx: -16, ty: -36, ta: 0.95, fx: 34, fy: -104, kind: 1 };
const RAIN: Pose = { fx: 36, fy: -106, gun: 0, hy: -2, hx: 1, jaw: 2, lean: -2, two: 0, tx: -16, ty: -36, ta: 0.95, kind: 0 };
const AIM: Pose = { fx: 46, fy: -60, ga: 0, lean: -3, bob: 2, rx: 19, tx: 4, ty: -50, ta: 0, hx: 1 };
const SPRAY: Pose = { tx: 2, ty: -48, ta: 0, lean: -4, bob: 3, lx: -19, rx: 19, jaw: 3, hx: 1, fx: 44, fy: -58, ga: 0 };
const TUCK: Pose = { bob: 6, lean: 7, hy: 3, hx: 3, tx: -8, ty: -34, ta: -0.2, lx: -20, rx: 12 };
const RUSH: Pose = { bob: 5, lean: 14, hy: 3, hx: 5, tx: 0, ty: -36, ta: -0.1, lx: -26, rx: 24, jaw: 3, rush: 1 };
const ROAR: Pose = { hy: -4, hx: -2, jaw: 5, two: 0, fx: 48, fy: -84, tx: -42, ty: -70, ta: -1.25, lean: -3, puff: 1 };

const ANIMS: Figure["anims"] = {
  idle: { n: 8, fps: 7, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2, b = Math.round(0.6 - 0.6 * Math.cos(p)); return { bob: b, tw: p, fy: -58 + b, ty: -40 + b, puff: i === 5 ? 0.5 : 0 }; } },
  walk: { n: 8, fps: 8, loop: true, at: (i) => {
    const p = (i / 8) * Math.PI * 2, s = Math.sin(p);
    return { lx: -15 + 6 * Math.cos(p), ly: Math.max(0, -s) * 5, rx: 15 - 6 * Math.cos(p), ry: Math.max(0, s) * 5, bob: Math.round(1 + Math.cos(2 * p)), lean: 1, hx: s * 2.5, tw: p * 2, ny: -36 - (s > 0 ? 3 : 0), ca: -0.06 + s * 0.06, fy: -58 + s * 2, ty: -40 + s * 2 };
  } },
  // 0 Coin Spiral: the cane goes up and whirls, coins fly off it (phase two: he flings them by the pawful).
  wind0: { n: 6, fps: 12, hold: 3, at: (i) => (i < 3 ? mix({}, { ...TWIRL, ca: 1.5, toss: 0.3 }, ease(i / 2)) : { ...TWIRL, spin: ((i - 3) / 3) * Math.PI, toss: 0.5, seed: i }) },
  rel0: { n: 6, fps: 18, loop: true, at: (i) => ({ ...TWIRL, spin: (i / 6) * Math.PI, toss: 0.6 + (i % 3) * 0.2, seed: i, jaw: 3 }) },
  // 1 Make It Rain: a wad of notes thrown at the sky.
  wind1: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, { ...RAIN, fy: -96, toss: 0.2 }, ease(i / 3)) : { ...RAIN, fy: -96 - (i % 2) * 2, toss: 0.3, seed: i }) },
  rel1: { n: 7, fps: 12, at: (i) => ([
    { ...RAIN, toss: 0.7, seed: 1 }, { ...RAIN, fy: -110, toss: 1, seed: 2 }, { ...RAIN, fy: -110, toss: 1, seed: 3, jaw: 4 }, { ...RAIN, toss: 0.8, seed: 4 },
    { ...RAIN, toss: 0.5, seed: 5 }, mix(RAIN, {}, 0.5), mix(RAIN, {}, 0.85) ] as Pose[])[i] },
  // 2 Golden Gun: the gun comes level, a glint runs down the barrel; then the kick.
  wind2: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, { ...AIM, mg: 0.6 }, ease(i / 4)) : { ...AIM, mg: i % 2 ? 1 : 0.7, seed: i }) },
  rel2: { n: 6, fps: 14, at: (i) => ([
    { ...AIM, fl: 1, rc: 6, lean: -7, hx: -1, ga: -0.2, ta: -0.14 }, { ...AIM, fl: 0.4, rc: 5, lean: -6, ga: -0.3, ta: -0.2 }, { ...AIM, rc: 3, lean: -5, ga: -0.35, ta: -0.2 },
    { ...AIM, rc: 1, ga: -0.4, ta: -0.25 }, mix(AIM, {}, 0.5), mix(AIM, {}, 0.85) ] as Pose[])[i] },
  // 3 Tommy Sweep (phase two): braced, then the gun hammers from side to side.
  wind3: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, { ...SPRAY, ta: -0.3, mg: 0.5 }, ease(i / 3)) : { ...SPRAY, ta: -0.3, mg: 1, tx: 2 - (i % 2), seed: i }) },
  rel3: { n: 8, fps: 16, loop: true, at: (i) => ({ ...SPRAY, ta: -0.3 + 0.6 * (i < 4 ? i / 4 : (8 - i) / 4), fl: i % 2 ? 0.35 : 1, rc: i % 2 ? 0 : 3, hx: 1 + (i % 2), seed: i }) },
  // 4 Limo Charge (phase two): head down, then all of him at once.
  wind4: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, TUCK, ease(i / 3)) : { ...TUCK, bob: 6 + (i % 2), seed: i }) },
  go4: { n: 2, fps: 14, loop: true, at: (i) => ({ ...RUSH, ry: i ? 0 : 3, ly: i ? 3 : 0, bob: 5 - i, seed: i + 3 }) },
  rel4: { n: 5, fps: 11, at: (i) => mix({ ...RUSH, lean: 3, rush: 0 }, {}, ease(i / 4)) },
  // The phase change: he swells, the jacket goes, the roar.
  shift: { n: 10, fps: 8, hold: 8, at: (i) => ([
    { bob: 3, hy: 3, lean: 2, jk: 0.001 }, { bob: 5, hy: 5, lean: 3, jk: 0.001 }, { bob: 6, hy: 5, lean: 3, jk: 0.001, jaw: 1 }, { bob: 1, hy: 0, jk: 0.25, jaw: 3, two: 0 },
    { ...mix({}, ROAR, 0.6), jk: 0.5, two: 0 }, { ...ROAR, jk: 0.8 }, { ...ROAR, hy: -5 }, { ...ROAR, jaw: 6 }, { ...ROAR, seed: 1 }, { ...ROAR, hy: -5, jaw: 6, seed: 2 } ] as Pose[])[i] },
};

function paint(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX; g.oy = FGY;
  const FUR = g.mat(["#4a1c0c", "#6e2e10", "#964a16", "#c06a22", "#e08c38", "#f4b060", "#ffd898"]);
  const CREAM = g.mat(["#6a5444", "#8c7460", "#b09880", "#ccb8a0", "#e4d6c0", "#f6eede", "#fffcf4"]);
  const SUIT = g.mat(["#07070e", "#0e0e18", "#171726", "#222236", "#32324c", "#4a4a68", "#74749a"]);
  const SHIRT = g.mat(["#3c3e54", "#5e6078", "#868aa0", "#aaaec0", "#cccdd8", "#e6e6ec", "#fdfdf8"]);
  const RED = g.mat(["#3a0a14", "#6a101c", "#a01a22", "#d02a2a", "#f04a3a", "#ff8060", "#ffc0a0"]);
  const GOLD = g.mat(["#3a1e10", "#6a3a14", "#9a5e18", "#c88a22", "#e8b83a", "#f8dc6c", "#fff6b8"], 2.5);
  const DARK = g.mat(["#05060c", "#0a0c15", "#121522", "#1c2032", "#2a3048", "#444e6a", "#7a86a6"], 2);
  const SACK = g.mat(["#32220e", "#4e3818", "#6e5226", "#907038", "#b49252", "#d4b678", "#f0dca8"]);
  const PINK = g.mat(["#4a1c30", "#742c42", "#a04658", "#c86a78", "#e4909a", "#f6b8bc", "#ffe0dc"]);
  const WOOD = g.mat(["#1e100c", "#321a10", "#4a2814", "#663a1c", "#845028", "#a26c3a", "#c49058"]);
  const GREEN = g.mat(["#0c2a14", "#144220", "#1e5e2c", "#2c7e3c", "#44a454", "#6cc878", "#a8e8a8"]);
  const bob = P.bob, lean = P.lean, cx = lean * 0.4, cy = -44 + bob, RX = 34, RY = 31, top = cy - RY;
  const nS = [-29 + lean, -62 + bob], fS = [29 + lean, -62 + bob];
  const H = [6 + lean * 1.1 + P.hx, -90 + bob + P.hy];
  const tommy = rage, td = [Math.cos(P.ta), Math.sin(P.ta)];
  const nT = tommy ? [P.tx, P.ty] : [P.nx, P.ny];
  const nH = bend(nS[0], nS[1], nT[0], nT[1], 18, 18, 1);
  const fT = tommy && P.two > 0.5 ? [nH[2] + td[0] * 22 + td[1] * -4, nH[3] + td[1] * 22 + td[0] * 4] : [P.fx, P.fy];
  const fH = bend(fS[0], fS[1], fT[0], fT[1], 18, 18, fT[1] < fS[1] - 12 ? -1 : 1);
  const farFront = tommy && P.two > 0.5;

  const star = (x: number, y: number, a: number, pw: number, c0: string, c1: string) => {
    const len = 8 + pw * 15;
    for (let k = 0; k < 9; k++) { const an = a + (k - 4) * 0.32, l = len * (k % 2 ? 0.55 : 1) * (1 - Math.abs(k - 4) * 0.12); g.line(x, y, x + Math.cos(an) * l, y + Math.sin(an) * l, { em: k % 2 ? c1 : c0, make: true, mat: GOLD }, k === 4 ? 3 : 2); }
    g.disc(x, y, 2.5 + pw * 3.5, { em: "#ffffff", make: true, mat: GOLD });
    g.lights.push({ x, y, z: 26, c: "#fff0b0", p: 0.8 * pw, r: 110 });
  };
  const paw = (x: number, y: number, z: number) => { g.begin(z); g.blob(x, y, 6.4, 6, FUR); g.blob(x + 1.5, y + 2, 3, 2.4, CREAM); g.px(x - 2, y - 3, { tone: 0.16 }); };
  const arm = (S: number[], J: number[], z: number) => {
    g.begin(z);
    if (rage) {
      g.limb(S[0], S[1], J[0], J[1], 10, 9, SHIRT);
      g.limb(J[0], J[1], J[2], J[3], 7.6, 6.4, FUR);
      g.blob(J[0], J[1], 9.4, 9.4, SHIRT);
      for (let k = 0; k < 3; k++) { const t = 0.35 + k * 0.2; g.px(J[0] + (J[2] - J[0]) * t, J[1] + (J[3] - J[1]) * t - 2, { tone: -0.16 }); g.px(J[0] + (J[2] - J[0]) * t + 1, J[1] + (J[3] - J[1]) * t + 2, { tone: -0.16 }); }
    } else {
      g.limb(S[0], S[1], J[0], J[1], 10.4, 9, SUIT);
      g.limb(J[0], J[1], J[2], J[3], 8.6, 7, SUIT);
      const dx = J[2] - J[0], dy = J[3] - J[1], l = Math.hypot(dx, dy) || 1, qx = -dy / l, qy = dx / l, c0 = [J[2] - (dx / l) * 6, J[3] - (dy / l) * 6];
      g.line(c0[0] - qx * 7, c0[1] - qy * 7, c0[0] + qx * 7, c0[1] + qy * 7, { mat: SHIRT }, 3);
      g.px(c0[0] + qx * 3, c0[1] + qy * 3, { mat: GOLD });
    }
  };
  const leg = (hx: number, fx: number, lift: number, z: number) => {
    g.begin(z);
    g.limb(hx + cx, -17 + bob * 0.5, fx, -9 - lift, 10, 7.6, SUIT);
    g.begin(z + 0.4);
    g.limb(fx - 1, -4.8 - lift, fx + 10, -4.2 - lift, 4.8, 4.2, DARK);
    g.rect(fx - 6, -10 - lift, 10, 3, { mat: SHIRT }); g.px(fx - 2, -9 - lift, { mat: DARK }); g.px(fx + 1, -9 - lift, { mat: DARK }); // spats
    g.rect(fx - 7, -1 - lift, 23, 1, { tone: -0.5 });
  };
  const bag = (x: number, z: number) => {
    g.begin(z);
    g.blob(x, -15 + bob * 0.4, 10, 9.6, SACK); g.blob(x, -26 + bob * 0.4, 4.4, 3, SACK);
    g.rect(x - 4, -24 + bob * 0.4, 9, 2, { mat: WOOD });
    const y0 = -18 + bob * 0.4;
    for (const [dx, dy] of [[0, -1], [0, 0], [-1, 0], [1, 0], [-1, 1], [0, 2], [1, 3], [-1, 4], [0, 4], [1, 4], [0, 5]]) g.px(x + dx, y0 + dy, { mat: GREEN, tone: -0.2 });
  };
  const gun = (z: number) => {
    // The golden gun (phase one), in the far paw.
    const a = P.ga, d = [Math.cos(a), Math.sin(a)], bx = fH[2] - d[0] * P.rc, by = fH[3] - 3 - d[1] * P.rc;
    g.begin(z);
    g.limb(bx, by, bx + d[0] * 17, by + d[1] * 17, 2.8, 2.4, GOLD);
    g.blob(bx + d[0] * 4, by + d[1] * 4, 4, 4, GOLD);
    g.limb(bx - d[0] * 2, by - d[1] * 2, bx - d[0] * 3 - d[1] * -6, by - d[1] * 3 + d[0] * 6, 2.6, 2.2, WOOD);
    const mz = [bx + d[0] * 19, by + d[1] * 19];
    if (P.mg > 0) {
      const l = 3 + P.mg * 5;
      for (const [ux, uy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) g.line(mz[0], mz[1], mz[0] + ux * l, mz[1] + uy * l, { em: "#fff6c8" + hex2(230), air: true });
      g.px(mz[0], mz[1], { em: "#ffffff", make: true, mat: GOLD });
      g.lights.push({ x: mz[0], y: mz[1], z: 18, c: "#ffd060", p: 0.7 * P.mg, r: 60 });
    }
    if (P.fl > 0) star(mz[0] + d[0] * 5, mz[1] + d[1] * 5, a, P.fl, "#fff6c8", "#ffb040");
  };
  const tommyGun = (z: number) => {
    const d = td, q = [-d[1], d[0]], bx = nH[2] - d[0] * P.rc, by = nH[3] - d[1] * P.rc, at = (t: number, s = 0) => [bx + d[0] * t + q[0] * s, by + d[1] * t + q[1] * s];
    g.begin(z);
    const s0 = at(-20, 3), s1 = at(-6, 0), b0 = at(-7), b1 = at(30), m0 = at(30), m1 = at(46), dr = at(13, 8), fg = at(22, 5);
    g.limb(s0[0], s0[1], s1[0], s1[1], 5.4, 3.6, WOOD);
    g.limb(b0[0], b0[1], b1[0], b1[1], 4.6, 4, DARK);
    g.limb(m0[0], m0[1], m1[0], m1[1], 2.4, 2.4, DARK);
    for (const t of [33, 37, 41]) { const p0 = at(t, -2), p1 = at(t, 2); g.line(p0[0], p0[1], p1[0], p1[1], { tone: 0.2 }); }
    g.begin(z + 0.3);
    g.blob(dr[0], dr[1], 8, 8, DARK); g.disc(dr[0], dr[1], 3, { tone: 0.16 }); g.px(dr[0], dr[1], { mat: GOLD });
    g.limb(fg[0], fg[1], fg[0] + q[0] * 3, fg[1] + q[1] * 3, 2.2, 2.2, WOOD);
    const mz = at(48);
    if (P.mg > 0) { g.px(mz[0], mz[1], { em: "#ffe890", make: true, mat: GOLD }); g.lights.push({ x: mz[0], y: mz[1], z: 18, c: "#ffc860", p: 0.6 * P.mg, r: 56 }); }
    if (P.fl > 0) {
      star(mz[0] + d[0] * 4, mz[1] + d[1] * 4, P.ta, P.fl, "#fff6c8", "#ffb040");
      // spent cases jump out of the breech
      for (let k = 0; k < 3; k++) { const c = at(4 - k * 4 - rnd(P.seed + k) * 4, -6 - k * 4 - rnd(P.seed * 3 + k) * 6); g.rect(c[0], c[1], 2, 1, { mat: GOLD, make: true }); }
    }
  };

  // ---- back to front: tail, far bag, far arm.
  g.begin(0.5);
  let tx = -24 + cx, ty = -20 + bob, th = Math.PI * 1.04;
  for (let i = 0; i < 13; i++) {
    const a = i / 13, r0 = 6.4 - a * 2.2, nxp = tx + Math.cos(th) * 5, nyp = ty + Math.sin(th) * 5;
    g.limb(tx, ty, nxp, nyp, r0, r0 - 0.1, i > 10 ? CREAM : FUR);
    if (i % 3 === 1) for (let k = -4; k <= 4; k++) g.px(tx + Math.sin(th) * k, ty - Math.cos(th) * k, { tone: -0.17 });
    tx = nxp; ty = nyp; th += 0.16 + Math.sin(P.tw + a * 4) * 0.18 * (0.3 + a);
  }
  bag(33 + cx, 1.5);
  if (!farFront) { arm(fS, fH, 2); if (!rage && P.gun > 0.5) gun(2.5); paw(fH[2], fH[3], 3); }
  g.begin(3); g.blob(fS[0], fS[1], 11, 10, rage ? SHIRT : SUIT);
  leg(13, P.rx, P.ry, 3.2);
  leg(-13, P.lx, P.ly, 4);
  // The body.
  g.begin(5);
  g.blob(cx, cy, RX, RY, rage ? SHIRT : SUIT, 0, 0.88);
  g.blob(nS[0] + 3, nS[1] + 1, 12, 10.5, rage ? SHIRT : SUIT);
  const vx = Math.round(cx + 5);
  const inBody = (x: number, y: number) => ((x - cx) / RX) ** 2 + ((y - cy) / RY) ** 2 < 1;
  if (!rage) {
    for (let x = Math.floor(cx - RX); x <= cx + RX; x++) if (((x % 5) + 5) % 5 === 0) for (let y = Math.floor(top); y <= cy + RY; y++) if (inBody(x, y)) g.px(x, y, { tone: 0.1 });
    // shirt front, lapels, tie
    const vh = 30;
    for (let j = 0; j < vh; j++) { const hw = Math.round(9 * (1 - j / vh)); g.rect(vx - hw, top + 4 + j, hw * 2 + 1, 1, { mat: SHIRT }); for (const o of [1, 2, 3]) { g.px(vx - hw - o, top + 4 + j, { tone: 0.16 }); g.px(vx + hw + o, top + 4 + j, { tone: -0.12 }); } }
    for (let j = 0; j < 24; j++) { const w = j < 4 ? 2 : j < 20 ? 1 + Math.round(j / 8) : 22 - j; g.rect(vx - w, top + 6 + j, w * 2 + 1, 1, { mat: RED }); }
    g.px(vx, cy + 8, { mat: GOLD }); g.px(vx, cy + 16, { mat: GOLD });
    g.rect(cx - 19, cy - 14, 6, 3, { mat: RED }); g.rect(cx - 19, cy - 14, 6, 1, { mat: SHIRT });
    // watch chain
    for (let k = 0; k <= 14; k++) { const x = cx - 14 + k * 2.3, y = cy + 2 + Math.sin((k / 14) * Math.PI) * 8; g.px(x, y, { mat: GOLD }); g.px(x, y + 1, { mat: GOLD, tone: -0.2 }); }
    g.begin(5.6); g.blob(cx + 20, cy + 4, 3.4, 3.4, GOLD); g.px(cx + 20, cy + 4, { tone: -0.3 });
  } else {
    // shirt, braces, the tie pulled loose; trousers and belt below
    for (let y = Math.floor(cy + 15); y <= cy + RY; y++) for (let x = Math.floor(cx - RX); x <= cx + RX; x++) if (inBody(x, y)) g.px(x, y, { mat: y < cy + 19 ? DARK : SUIT });
    g.rect(vx - 3, cy + 14, 7, 6, { mat: GOLD }); g.rect(vx - 1, cy + 16, 3, 2, { tone: -0.3 });
    for (const [x0, x1] of [[cx - 15, cx - 11], [cx + 20, cx + 17]]) for (let j = 0; j < 44; j++) { const x = x0 + ((x1 - x0) * j) / 44; g.rect(x - 1, top + 3 + j, 3, 1, { mat: RED }); }
    for (let j = 0; j < 22; j++) { const w = j < 3 ? 2 : j < 18 ? 1 + Math.round(j / 9) : 21 - j; g.rect(vx - w + Math.round(j * 0.25), top + 8 + j, w * 2 + 1, 1, { mat: RED }); }
    for (let j = 0; j < 7; j++) { const hw = Math.round(6 * (1 - j / 7)); g.rect(vx - hw, top + 3 + j, hw * 2 + 1, 1, { mat: FUR }); }
    for (const [x0, y0, l] of [[-22, 0, 9], [-10, 8, 11], [16, 4, 9], [24, -8, 6]]) for (let k = 0; k < l; k++) g.px(cx + x0 + k, cy + y0 + (k >> 1), { tone: -0.12 });
    g.px(vx, cy + 2, { tone: -0.3 }); g.px(vx, cy + 8, { tone: -0.3 });
  }
  bag(-33 + cx, 6.5);
  // Head: ears, skull, cheeks, muzzle, the face.
  const X = H[0], Y = H[1];
  g.begin(7.4);
  g.slab([[X - 18, Y - 7], [X - 16, Y - 24], [X - 4, Y - 12]], FUR, 2); g.slab([[X - 15, Y - 10], [X - 14.5, Y - 20], [X - 8, Y - 12.5]], PINK, 1);
  g.slab([[X + 9, Y - 12], [X + 21, Y - 24], [X + 23, Y - 7]], FUR, 2); g.slab([[X + 13, Y - 12.5], [X + 19.5, Y - 20], [X + 20.5, Y - 10]], PINK, 1);
  g.begin(8);
  g.blob(X, Y, 20, 16, FUR);
  g.blob(X - 17, Y + 5, 6.4, 5.4, FUR); g.blob(X + 19, Y + 5, 5.6, 5.2, FUR);
  for (const sx of [-5, 0, 5]) g.line(X + 1 + sx, Y - 15, X + 1 + sx * 0.7, Y - 9, { tone: -0.17 });
  for (const s of [-1, 1]) for (const dy of [0, 4]) g.line(X + 2 + s * 19, Y + 2 + dy, X + 2 + s * 13, Y + 3 + dy, { tone: -0.17 });
  if (P.jaw >= 1) { for (let j = 0; j < Math.round(P.jaw) + 2; j++) g.rect(X - 3, Y + 11 + j, 13, 1, { em: "#2a0812", make: true, mat: DARK }); g.rect(X, Y + 12 + Math.round(P.jaw), 7, 1, { em: "#d0485c" }); }
  g.begin(8.3);
  g.blob(X - 2, Y + 8, 6.4, 5.4, CREAM); g.blob(X + 8, Y + 8, 6.4, 5.4, CREAM);
  g.rect(X + 2, Y + 3, 3, 2, { mat: PINK, make: true }); g.px(X + 3, Y + 5, { tone: -0.4 });
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) g.px(X + 3 + s * (1 + k), Y + 9 + (k < 3 ? 0 : -1), { tone: -0.42 });
  if (P.jaw >= 1) { g.rect(X - 1, Y + 11, 2, 3, { em: "#fffcf0" }); g.rect(X + 7, Y + 11, 2, 3, { em: "#f8dc6c" }); } else g.px(X + 7, Y + 10, { em: "#f8dc6c" }); // a gold tooth
  // eyes: heavy-lidded and smug; wide and red in phase two
  // set pixel by pixel (owner 17.11.: faces built from shapes never read): almond cat eyes with a slit pupil, the
  // heavy upper lid cutting them in half until he gets angry
  const wide = rage || P.jaw > 3;
  const EYE = wide ? [".oooooo.", "oWYYkYYo", "oYYYkYYo", "oYYYkYYo", ".oyykyo.", "..oooo.."] : ["oooooooo", "oWYYkYYo", ".oyykyo.", "..oooo.."];
  const EK = { o: { em: "#160a10" }, k: { em: "#160a10" }, W: { em: "#ffffff" }, Y: { em: rage ? "#ff5a36" : "#e0dc48" }, y: { em: rage ? "#c8401e" : "#b0a830" } };
  for (const ex of [X - 9, X + 8]) {
    g.stamp(ex - 1, Y - (wide ? 6 : 5), EYE, EK);
    g.line(ex - 2, Y - 8 + (ex < X ? (rage ? -2 : 0) : rage ? 2 : 0), ex + 8, Y - 8 + (ex < X ? (rage ? 2 : 0) : rage ? -2 : 0), { tone: -0.34 }, 2);
  }
  for (const s of [-1, 1]) for (const dy of [-2, 1, 4]) for (let k = 3; k < 14; k++) g.px(X + 3 + s * (8 + k), Y + 8 + (dy * k) / 13, { em: "#fff8ec" + hex2(150 - k * 7), air: true });
  // cigar, ember and smoke
  const c0 = [X + 9, Y + 11 + P.jaw * 0.5], c1 = [X + 24, Y + 9 + P.jaw * 0.5], hot = Math.max(P.puff, rage ? 0.7 : 0);
  g.begin(8.6);
  g.limb(c0[0], c0[1], c1[0], c1[1], 1.9, 1.9, WOOD); g.px(c0[0] + 4, c0[1] - 1, { mat: GOLD }); g.px(c0[0] + 4, c0[1], { mat: GOLD });
  g.rect(c1[0], c1[1] - 1, 2, 3, { em: hot > 0.4 ? "#fff0a0" : "#ff8a3a", make: true, mat: RED }); g.px(c1[0] + 2, c1[1], { em: "#ff4a1a", make: true, mat: RED });
  g.lights.push({ x: c1[0] + 2, y: c1[1], z: 16, c: "#ff6a2a", p: 0.25 + hot * 0.5, r: 36 });
  for (let j = 0; j < 12; j++) {
    const sx = c1[0] + 3 + Math.sin(j * 0.7 + P.tw) * (2 + j * 0.3) + j * 0.5, sy = c1[1] - 3 - j * 2.6, r0 = hot > 0.4 ? 1.6 + j * 0.12 : j % 3 ? 0.6 : 1.1;
    g.disc(sx, sy, r0, { em: "#c8c8d8" + hex2(120 - j * 9), air: true });
  }
  // Top hat with a red band.
  g.begin(9.4);
  g.blob(X + 1, Y - 14.5, 20, 3.8, DARK, -0.06, 0.6);
  g.begin(9.6);
  g.slab([[X - 11, Y - 16], [X - 12.5, Y - 34], [X + 12, Y - 36], [X + 13.5, Y - 17]], DARK, 2.2);
  g.line(X - 11, Y - 19, X + 13, Y - 20, { mat: RED }, 3);
  for (let j = 0; j < 12; j++) g.px(X - 8, Y - 32 + j, { tone: 0.16 });
  // A handful thrown at the sky: notes or coins.
  if (P.toss > 0) {
    const n = 16, ox = fH[2], oy = fH[3] - 8;
    for (let k = 0; k < n; k++) {
      const a = -Math.PI * (0.1 + 0.8 * rnd(k * 3 + 1)), d = 5 + P.toss * (10 + rnd(k * 7 + P.seed) * 30), x = ox + Math.cos(a) * d * 1.2, y = oy + Math.sin(a) * d + (P.toss > 0.8 ? rnd(k + P.seed * 2) * 10 : 0);
      g.begin(12 + k * 0.01);
      if (P.kind > 0.5) { g.blob(x, y, 2.2, k % 2 ? 2.2 : 1.2, GOLD); }
      else { const r = rnd(k + P.seed) * 3; g.slab([[x - 3, y - 1.5 + r * 0.3], [x + 3, y - 2 - r * 0.3], [x + 3.4, y + 1.2], [x - 2.6, y + 1.8]], GREEN, 0.8); g.px(x, y, { tone: 0.24 }); }
    }
    if (P.kind > 0.5) g.lights.push({ x: ox, y: oy - 10, z: 20, c: "#ffd060", p: 0.5 * P.toss, r: 70 });
  }
  // The jacket, on its way off (phase change).
  if (P.jk > 0.01 && P.jk < 1) {
    const k = P.jk, jx = -30 - k * 44, jy = -70 - k * 60 + k * k * 64;
    g.begin(13); g.blob(jx, jy, 17, 10, SUIT, k * 3, 0.8); g.blob(jx + Math.cos(k * 3) * 15, jy + Math.sin(k * 3) * 13, 8, 5, SUIT, k * 3 + 1);
    for (let x = -14; x <= 14; x += 5) for (let y = -8; y <= 8; y++) g.px(jx + x, jy + y, { tone: 0.1 });
  }
  if (farFront) { arm(fS, fH, 9.9); }
  // Near arm and what it holds.
  arm(nS, nH, 10);
  if (rage) { tommyGun(11); if (farFront) paw(fH[2], fH[3], 11.6); }
  else if (P.spin >= 0) {
    // The cane whirls overhead and throws coins off its ends.
    const hx = nH[2], hy = nH[3], e = (a: number, k = 1) => [hx + Math.cos(a) * 30 * k, hy - 5 + Math.sin(a) * 9 * k];
    for (let s = 1; s <= 10; s++) for (const side of [0, Math.PI]) { const a = P.spin + side - s * 0.08, al = hex2(128 * (1 - s / 11)); for (const k of [1, 0.9, 0.8]) { const p = e(a, k); g.px(p[0], p[1], { em: "#ffe890" + al, air: true }); g.px(p[0] + 1, p[1], { em: "#ffe890" + al, air: true }); } }
    const a0 = e(P.spin), a1 = e(P.spin + Math.PI);
    g.begin(11); g.limb(a0[0], a0[1], a1[0], a1[1], 1.8, 1.8, DARK); g.blob(a0[0], a0[1], 3.4, 3.4, GOLD); g.blob(a1[0], a1[1], 2, 2, GOLD);
    for (let k = 0; k < 10; k++) { const a = rnd(k * 5 + P.seed) * Math.PI * 2, d = 0.9 + rnd(k + P.seed * 3) * 0.9, p = e(a, d); g.begin(11.5 + k * 0.01); g.blob(p[0], p[1] - rnd(k * 9 + P.seed) * 8, 2.2, k % 2 ? 2.2 : 1.2, GOLD); }
    g.lights.push({ x: hx, y: hy - 6, z: 20, c: "#ffd060", p: 0.6, r: 80 });
  } else {
    const u = [Math.sin(P.ca), -Math.cos(P.ca)], hx = nH[2], hy = nH[3], LEN = 50;
    const butt = [hx - u[0] * P.cg, hy - u[1] * P.cg], tip = [hx + u[0] * (LEN - P.cg), hy + u[1] * (LEN - P.cg)];
    g.begin(11); g.limb(butt[0], butt[1], tip[0], tip[1], 1.8, 1.8, DARK); g.blob(tip[0], tip[1], 3.6, 3.6, GOLD); g.blob(butt[0], butt[1], 2, 2, GOLD);
  }
  paw(nH[2], nH[3], 12);
  if (P.rush > 0) for (let k = 0; k < 9; k++) {
    const y = -14 - k * 11 + Math.round(rnd(k + P.seed * 5) * 6), x0 = -46 + lean * 0.5 - rnd(k * 3 + P.seed) * 22, len = 12 + rnd(k * 7 + P.seed) * 26;
    for (let i = 0; i < len; i++) g.px(x0 - i, y, { em: (k % 3 ? "#ffd25c" : "#fff6dc") + hex2(120 * (1 - i / len)), air: true });
  }
  const out = g.render(rage ? "#ff4a3a" : "#6a8cff", rage ? 0.5 : 0.42);
  out.outline("#120e1c");
  return out;
}

// What his moves throw, over the rendered figure: the flash and the spent cases, coins and notes, the whirl of the cane,
// the jacket on its way off, cigar smoke and the lines of the charge. The joints are the ones from paint().
function fx(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX; g.oy = FGY;
  const SUIT = g.mat(["#0e0e1c", "#1a1a30", "#2a2a4c", "#3c3c66", "#55558a", "#7878a8", "#a0a0cc"]);
  const GOLD = g.mat(["#3a1e10", "#6a3a14", "#9a5e18", "#c88a22", "#e8b83a", "#f8dc6c", "#fff6b8"], 2.5);
  const GREEN = g.mat(["#0c2a14", "#144220", "#1e5e2c", "#2c7e3c", "#44a454", "#6cc878", "#a8e8a8"]);
  const { bob, lean } = P, two = rage && P.two > 0.5, td = [Math.cos(P.ta), Math.sin(P.ta)];
  const nS = [-29 + lean, -62 + bob], fS = [29 + lean, -62 + bob], nT = rage ? [P.tx, P.ty] : [P.nx, P.ny], nH = bend(nS[0], nS[1], nT[0], nT[1], 18, 18, 1);
  const fT = two ? [nH[2] + td[0] * 22 - td[1] * 4, nH[3] + td[1] * 22 + td[0] * 4] : [P.fx, P.fy], fH = bend(fS[0], fS[1], fT[0], fT[1], 18, 18, fT[1] < fS[1] - 12 ? -1 : 1);
  const star = (x: number, y: number, a: number, pw: number) => {
    const len = 8 + pw * 15;
    for (let k = 0; k < 9; k++) { const an = a + (k - 4) * 0.32, l = len * (k % 2 ? 0.55 : 1) * (1 - Math.abs(k - 4) * 0.12); g.line(x, y, x + Math.cos(an) * l, y + Math.sin(an) * l, { em: k % 2 ? "#ffb040" : "#fff6c8", make: true, mat: GOLD }, k === 4 ? 3 : 2); }
    g.disc(x, y, 2.5 + pw * 3.5, { em: "#ffffff", make: true, mat: GOLD });
  };
  // cigar smoke
  const X = 6 + lean * 1.1 + P.hx, Y = -90 + bob + P.hy, sx = X + 27, sy = seen(Y + 8 + P.jaw * 0.5, 35), hot = Math.max(P.puff, rage ? 0.7 : 0);
  for (let j = 0; j < 12; j++) g.disc(sx + Math.sin(j * 0.7 + P.tw) * (2 + j * 0.3) + j * 0.5, sy - 3 - j * 2.6, hot > 0.4 ? 1.6 + j * 0.12 : j % 3 ? 0.6 : 1.1, { em: "#c8c8d8" + hex2(120 - j * 9), air: true });
  // the muzzle, of the golden gun or the tommy gun
  if (P.fl > 0 || P.mg > 0) {
    const a = rage ? P.ta : P.ga, d = [Math.cos(a), Math.sin(a)], len = rage ? 46 : 20, hx = rage ? nH[2] : fH[2], hy = rage ? nH[3] - 0.6 : fH[3] - 5.8;
    const mx = hx + d[0] * (len - P.rc), my = seen(hy + d[1] * (len - P.rc), rage ? 31 : 20);
    if (P.mg > 0 && !(P.fl > 0)) {
      const l = 3 + P.mg * 5;
      for (const [ux, uy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) g.line(mx, my, mx + ux * l, my + uy * l, { em: "#fff6c8e6", air: true });
      g.px(mx, my, { em: "#ffffff", make: true, mat: GOLD });
    }
    if (P.fl > 0) {
      star(mx + d[0] * 5, my + d[1] * 5, a, P.fl);
      if (rage) for (let k = 0; k < 4; k++) { g.begin(12); g.rect(hx + d[0] * 6 - k * 4 - rnd(P.seed + k) * 5, my - d[1] * 40 - 9 - k * 4 - rnd(P.seed * 3 + k) * 8, 3, 2, { mat: GOLD, make: true }); }
    }
  }
  // a handful thrown at the sky
  if (P.toss > 0) for (let k = 0; k < 16; k++) {
    const a = -Math.PI * (0.1 + 0.8 * rnd(k * 3 + 1)), d = 5 + P.toss * (10 + rnd(k * 7 + P.seed) * 30), x = fH[2] + Math.cos(a) * d * 1.2, y = seen(fH[3] - 8, 14) + Math.sin(a) * d + (P.toss > 0.8 ? rnd(k + P.seed * 2) * 10 : 0);
    g.begin(12 + k * 0.01);
    if (P.kind > 0.5) g.blob(x, y, 2.4, k % 2 ? 2.4 : 1.2, GOLD);
    else { const r = rnd(k + P.seed) * 3; g.slab([[x - 3.6, y - 1.8 + r * 0.3], [x + 3.6, y - 2.4 - r * 0.3], [x + 4, y + 1.4], [x - 3, y + 2.2]], GREEN, 0.8); g.px(x, y, { tone: 0.24 }); }
  }
  // the cane's whirl, throwing coins
  if (!rage && P.spin >= 0) {
    const hx = nH[2], hy = seen(nH[3] - 5, 20), e = (a: number, k = 1) => [hx + Math.cos(a) * 30 * k, hy + Math.sin(a) * 11 * k];
    for (let s = 1; s <= 12; s++) for (const side of [0, Math.PI]) { const a = P.spin + side - s * 0.08, al = hex2(170 * (1 - s / 13)); for (const k of [1.05, 0.95, 0.85]) { const p = e(a, k); g.rect(p[0], p[1], 2, 1, { em: "#ffe890" + al, air: true }); } }
    for (let k = 0; k < 10; k++) { const a = rnd(k * 5 + P.seed) * Math.PI * 2, p = e(a, 0.9 + rnd(k + P.seed * 3) * 0.9); g.begin(11.5 + k * 0.01); g.blob(p[0], p[1] - rnd(k * 9 + P.seed) * 8, 2.4, k % 2 ? 2.4 : 1.2, GOLD); }
  }
  if (P.jk > 0.01 && P.jk < 1) {
    const k = P.jk, jx = -30 - k * 44, jy = -70 - k * 60 + k * k * 64;
    g.begin(13); g.blob(jx, jy, 17, 10, SUIT, k * 3, 0.8); g.blob(jx + Math.cos(k * 3) * 15, jy + Math.sin(k * 3) * 13, 8, 5, SUIT, k * 3 + 1);
    for (let x = -14; x <= 14; x += 5) for (let y = -8; y <= 8; y++) g.px(jx + x, jy + y, { tone: 0.1 });
  }
  if (P.rush > 0) for (let k = 0; k < 9; k++) {
    const y = -14 - k * 11 + Math.round(rnd(k + P.seed * 5) * 6), x0 = -46 + lean * 0.5 - rnd(k * 3 + P.seed) * 22, len = 12 + rnd(k * 7 + P.seed) * 26;
    for (let i = 0; i < len; i++) g.px(x0 - i, y, { em: (k % 3 ? "#ffd25c" : "#fff6dc") + hex2(150 * (1 - i / len)), air: true });
  }
  return g.render("#6a8cff", 0.3);
}

export const FATCAT: Figure = { base: BASE, switches: ["two", "gun", "kind", "spin"], anims: ANIMS, paint, fx, scheme: "moves" };
