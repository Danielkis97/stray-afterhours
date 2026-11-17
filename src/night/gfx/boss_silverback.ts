// Sergeant Silverback, Riot Squad, as a posed figure (see gfx/bossrig): a silverback gorilla in riot gear, a navy
// vest with a yellow band, a helmet with a visor and a red-and-blue light, a clear riot shield on the near arm and a
// stun baton in the far fist. Phase two: the shield is gone, the visor cracked, the baton crackling, a pepperball
// launcher slung for the rubber bullets. Drawing only.
import type { Pix } from "./pixel";
import { Rig, bend } from "./rig";
import { FW, FH, FCX, FGY, blender, ease, rnd, hex2, type Figure, type Pose } from "./figure";

const BASE: Pose = {
  bob: 0, lean: 0, hx: 0, hy: 0, jaw: 0,
  lx: -15, ly: 0, rx: 15, ry: 0,
  nx: -32, ny: -40, // near fist (the shield arm)
  sx: -30, sy: -64, sw: 22, sa: 0, // shield: centre, visible width (narrow when held in front, edge on), tilt
  fx: 34, fy: -44, ba: -1.15, // far fist and the baton's angle (0 points forward, negative up)
  zap: 0, gas: 0, gun: 0, fl: 0, rc: 0, // baton charge, canister in the far fist, launcher up, muzzle flash, recoil
  dust: 0, rush: 0, swing: 0, toss: 0, drop: 0, beat: 0, seed: 0,
};
const mix = blender(BASE, ["gun", "gas"]);

const BRACE: Pose = { bob: 5, lean: 6, hy: 3, hx: 3, nx: 14, ny: -58, sx: 24, sy: -66, sw: 10, sa: -0.05, fx: 6, fy: -50, ba: -0.4, lx: -20, rx: 12 };
const BASH: Pose = { ...BRACE, bob: 4, lean: 14, hx: 5, lx: -26, rx: 24, sx: 34, nx: 24, rush: 1, jaw: 2 };
const LOB: Pose = { fx: -6, fy: -112, gas: 1, ba: -2.2, lean: -5, hx: -2, hy: -1, nx: -34, ny: -56, bob: -1, rx: 18 };
const OVERHEAD: Pose = { fx: 4, fy: -122, ba: -1.75, nx: -2, ny: -112, sx: -34, sy: -70, sw: 20, hy: -3, hx: -1, jaw: 3, bob: -2, lean: -3 };
const SLAM: Pose = { fx: 38, fy: -34, ba: 0.55, nx: 28, ny: -40, sx: -30, sy: -60, sw: 22, bob: 7, lean: 10, hy: 4, hx: 4, jaw: 4, lx: -20, rx: 20 };
const AIM: Pose = { gun: 1, fx: 44, fy: -66, nx: 30, ny: -62, ba: -1.2, lean: -3, bob: 3, rx: 19, lx: -17 };
const POINT: Pose = { fx: 46, fy: -70, ba: -0.12, zap: 0.5, lean: -2, hx: 1, bob: 1 };
const ROAR: Pose = { hy: -5, hx: -2, jaw: 5, nx: -26, ny: -98, fx: 30, fy: -104, ba: -1.9, lean: -3, bob: -1 };

const ANIMS: Figure["anims"] = {
  idle: { n: 8, fps: 7, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2, b = Math.round(0.7 - 0.7 * Math.cos(p)); return { bob: b, fy: -44 + b, ny: -40 + b, sy: -58 + b, ba: -1.15 + 0.05 * Math.sin(p), zap: i === 3 ? 0.25 : 0 }; } },
  walk: { n: 8, fps: 9, loop: true, at: (i) => {
    const p = (i / 8) * Math.PI * 2, s = Math.sin(p), b = Math.round(1 + Math.cos(2 * p));
    return { lx: -14 + 9 * Math.cos(p), ly: Math.max(0, -s) * 5, rx: 15 - 9 * Math.cos(p), ry: Math.max(0, s) * 5, bob: b, lean: 2, hx: s * 1.5, fy: -44 + b + s * 2, ny: -40 + b - s * 2, sy: -58 + b - s * 2 };
  } },
  // 0 Shield Bash: shield up in front, head down behind it; then all of him behind the shield.
  wind0: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, BRACE, ease(i / 3)) : { ...BRACE, bob: 5 + (i % 2), seed: i }) },
  go0: { n: 2, fps: 14, loop: true, at: (i) => ({ ...BASH, ry: i ? 0 : 3, ly: i ? 3 : 0, bob: 4 - i, seed: i + 3 }) },
  rel0: { n: 6, fps: 11, at: (i) => mix({ ...BASH, lean: 6, rush: 0, dust: 1 - i / 5 }, {}, ease(i / 5)) },
  // 1 Tear Gas: a canister off the belt, the arm right back; the lob.
  wind1: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, LOB, ease(i / 4)), gas: i > 1 ? 1 : 0 } : { ...LOB, fy: -112 - (i % 2), seed: i }) },
  rel1: { n: 6, fps: 13, at: (i) => ([
    { fx: 40, fy: -88, ba: -0.6, lean: 5, hx: 2, toss: 0.25, nx: -34, ny: -56 }, { fx: 46, fy: -70, ba: -0.3, lean: 6, hx: 3, toss: 0.55, seed: 1 }, { fx: 42, fy: -60, ba: -0.6, lean: 4, toss: 0.85, seed: 2 },
    { fx: 38, fy: -56, ba: -0.9, lean: 2, toss: 1, seed: 3 }, mix({ fx: 38, fy: -56, ba: -0.9 }, {}, 0.5), {} ] as Pose[])[i] },
  // 2 Baton Quake: both fists on the baton over his head; the slam, the street jumps.
  wind2: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, { ...OVERHEAD, zap: 0.4 }, ease(i / 4)) : { ...OVERHEAD, zap: i % 2 ? 1 : 0.7, fy: -122 - (i % 2), seed: i }) },
  rel2: { n: 7, fps: 14, at: (i) => ([
    { ...SLAM, zap: 1, dust: 1 }, { ...SLAM, zap: 0.8, dust: 0.8, seed: 1 }, { ...SLAM, zap: 0.5, dust: 0.55, bob: 6, seed: 2 }, { ...SLAM, zap: 0.2, dust: 0.3, bob: 5, seed: 3 },
    mix(SLAM, {}, 0.4), mix(SLAM, {}, 0.7), {} ] as Pose[])[i] },
  // 3 Rubber Bullets (phase two): the launcher comes round off his back; three bursts.
  wind3: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, { ...AIM, gun: 1 }, ease(i / 3)) : { ...AIM, rc: i % 2, seed: i }) },
  rel3: { n: 8, fps: 14, loop: true, at: (i) => ({ ...AIM, fl: i % 3 === 0 ? 1 : i % 3 === 1 ? 0.4 : 0, rc: i % 3 === 0 ? 4 : 1, lean: -4, hx: i % 2 ? -1 : 0, seed: i }) },
  // 4 Taser Line (phase two): the baton points down the street and charges; three lines of blue.
  wind4: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, POINT, ease(i / 4)) : { ...POINT, zap: i % 2 ? 1 : 0.75, seed: i }) },
  rel4: { n: 6, fps: 13, at: (i) => ({ ...POINT, zap: 1.2 - i * 0.18, swing: i < 3 ? 1 : 0, rc: i === 0 ? 3 : 0, seed: i }) },
  // 5 Double Baton (phase two): a backhand, a forehand, then straight down the middle.
  wind5: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, { fx: -12, fy: -96, ba: -2.4, lean: -4, hx: -2, zap: 0.5 }, ease(i / 3)) : { fx: -12, fy: -96, ba: -2.4, lean: -4, hx: -2, zap: 0.7 + (i % 2) * 0.3, seed: i }) },
  rel5: { n: 9, fps: 14, at: (i) => ([
    { fx: 44, fy: -60, ba: 0.2, lean: 6, zap: 1, swing: 1 }, { fx: 46, fy: -50, ba: 0.5, lean: 6, zap: 0.7, swing: 0.6, seed: 1 }, { fx: 30, fy: -88, ba: -1.6, lean: 0, zap: 0.6 },
    { fx: 10, fy: -112, ba: -1.9, lean: -3, zap: 0.9, seed: 2 }, { fx: 46, fy: -42, ba: 0.7, lean: 9, bob: 5, zap: 1, swing: 1, dust: 0.8 }, { fx: 44, fy: -40, ba: 0.65, lean: 8, bob: 4, zap: 0.6, dust: 0.5, seed: 3 },
    { fx: 40, fy: -46, ba: 0.2, lean: 4, bob: 2, dust: 0.2 }, mix({ fx: 40, fy: -46, ba: 0.2 }, {}, 0.5), {} ] as Pose[])[i] },
  // The phase change: he throws the shield down, beats his chest, the roar.
  shift: { n: 10, fps: 8, hold: 8, at: (i) => ([
    { bob: 2, hy: 2, nx: -20, ny: -60, sx: -22, sy: -70 }, { bob: 3, nx: 10, ny: -76, sx: 8, sy: -84, sa: 0.5, sw: 18 }, { bob: 1, drop: 0.3, nx: -10, ny: -46 }, { drop: 0.7, bob: 0, nx: -16, ny: -66, beat: 1, jaw: 2 },
    { drop: 1, nx: 6, ny: -74, beat: 0.5, jaw: 3 }, { drop: 1, nx: -16, ny: -66, beat: 1, jaw: 4 }, { ...ROAR, drop: 1 }, { ...ROAR, drop: 1, hy: -6 }, { ...ROAR, drop: 1, seed: 1 }, { ...ROAR, drop: 1, hy: -6, seed: 2 } ] as Pose[])[i] },
};

function paint(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX; g.oy = FGY;
  const FUR = g.mat(["#0e0e14", "#1a1a22", "#282832", "#383844", "#4c4c5a", "#666676", "#8e8e9e"]);
  const SILVER = g.mat(["#3a3a46", "#545462", "#70707e", "#90909e", "#b0b0be", "#d0d0dc", "#f4f4fa"]);
  const SKIN = g.mat(["#1a1a20", "#2a2a32", "#3c3c46", "#50505c", "#686874", "#848490", "#a8a8b4"]);
  const NAVY = g.mat(["#060a16", "#0c1426", "#142038", "#1e2e4e", "#2a4068", "#3e5a88", "#6282b0"], 1);
  const YEL = g.mat(["#3a2a06", "#6a4c0c", "#9a7014", "#c8981e", "#e8c030", "#f8dc60", "#fff4b0"]);
  const STEEL = g.mat(["#10121d", "#202537", "#384056", "#545f76", "#7c889e", "#a8b4c6", "#e2ecf4"], 2.5);
  const RUBBER = g.mat(["#050508", "#0c0c12", "#16161e", "#22222c", "#30303c", "#444452", "#62626e"], 1.5);
  const GLASS = g.mat(["#0a1a2a", "#123048", "#1e4e6c", "#2e7090", "#4e98b4", "#86c4dc", "#d0f0ff"], 3);
  const CAN = g.mat(["#1a2a10", "#2a4418", "#3e6222", "#548230", "#70a444", "#98c86a", "#cceaa0"], 1.5);
  const bob = P.bob, lean = P.lean, cx = lean * 0.45;
  const nS = [-16 + lean, -88 + bob], fS = [16 + lean, -88 + bob];
  const H = [8 + lean * 1.1 + P.hx, -104 + bob + P.hy];
  const nH = bend(nS[0], nS[1], P.nx, P.ny + bob * 0.3, 27, 26, 1);
  const fH = bend(fS[0], fS[1], P.fx, P.fy + bob * 0.3, 27, 26, P.fy < fS[1] - 14 ? -1 : 1);
  const shield = !rage && P.drop < 1, zap = Math.max(P.zap, rage ? 0.3 : 0);

  const fist = (x: number, y: number, z: number) => { g.begin(z); g.blob(x, y, 6.8, 6.2, SKIN); g.px(x - 2, y - 3, { tone: 0.18 }); g.px(x + 1, y - 3, { tone: 0.18 }); };
  const arm = (S: number[], J: number[], z: number, far: boolean) => {
    g.bias = far ? -0.12 : 0;
    g.begin(z);
    g.limb(S[0], S[1], J[0], J[1], 12, 10.5, FUR);
    g.blob(S[0], S[1], 13, 12, FUR);
    g.begin(z + 0.2);
    g.limb(J[0], J[1], J[2], J[3], 10.5, 8.4, FUR);
    // the silver of his back shows on the upper arm, a pad on the forearm
    for (let k = 0; k < 6; k++) { const t = 0.15 + k * 0.12; g.px(S[0] + (J[0] - S[0]) * t - 3, S[1] + (J[1] - S[1]) * t - 3, { mat: SILVER, own: true }); }
    const mx = (J[0] + J[2]) / 2, my = (J[1] + J[3]) / 2;
    g.begin(z + 0.4); g.blob(mx, my, 7.2, 7.2, NAVY, Math.atan2(J[3] - J[1], J[2] - J[0]), 0.7);
    fist(J[2], J[3], z + 0.6);
    g.bias = 0;
  };
  const leg = (hx: number, fx: number, lift: number, z: number) => {
    g.begin(z);
    g.limb(hx + cx, -30 + bob * 0.5, fx, -10 - lift, 12, 9.4, NAVY);
    g.begin(z + 0.3);
    g.limb(fx - 2, -5 - lift, fx + 11, -4.6 - lift, 5.6, 5, RUBBER); // boot
    g.rect(fx - 8, -1 - lift, 24, 1, { tone: -0.5 });
    g.begin(z + 0.4); g.blob(hx * 0.6 + fx * 0.4 + cx * 0.5, -19 - lift * 0.5 + bob * 0.3, 6.4, 5.6, RUBBER); // knee pad
  };
  const baton = (z: number) => {
    const a = P.ba, d = [Math.cos(a), Math.sin(a)], b0 = [fH[2] - d[0] * (4 + P.rc), fH[3] - d[1] * (4 + P.rc)], tip = [b0[0] + d[0] * 40, b0[1] + d[1] * 40];
    g.begin(z);
    g.limb(b0[0], b0[1], tip[0], tip[1], 2.8, 2.4, RUBBER);
    g.limb(b0[0] + d[0] * 6 - d[1] * 0, b0[1] + d[1] * 6, b0[0] + d[0] * 6 - d[1] * 9, b0[1] + d[1] * 6 + d[0] * 9, 2, 2, RUBBER); // side handle
    g.blob(tip[0], tip[1], 3, 3, STEEL);
    if (zap > 0) {
      for (let k = 0; k < 10; k++) { const an = rnd(k + P.seed * 7) * Math.PI * 2, l = 4 + rnd(k * 3 + P.seed) * 9 * zap; let x = tip[0], y = tip[1]; for (let j = 0; j < 3; j++) { const nx = x + Math.cos(an + (j - 1) * 0.7) * l / 3, ny = y + Math.sin(an + (j - 1) * 0.7) * l / 3; g.line(x, y, nx, ny, { em: k % 3 ? "#5af0ff" : "#ffffff", air: true }); x = nx; y = ny; } }
      g.disc(tip[0], tip[1], 1.5 + zap * 2, { em: "#e0ffff", make: true, mat: STEEL });
      g.lights.push({ x: tip[0], y: tip[1], z: 24, c: "#5af0ff", p: 0.9 * Math.min(1, zap), r: 70 });
    }
    if (P.swing > 0) {
      // the arc the baton just cut
      const o = fS;
      for (let k = 0; k < 30; k++) { const an = a - 1.2 + k * 0.04, r0 = 54 + (k % 3); g.px(o[0] + Math.cos(an) * r0, o[1] + Math.sin(an) * r0, { em: (k % 2 ? "#5af0ff" : "#e0ffff") + hex2(170 * P.swing * (k / 30)), air: true }); }
    }
  };
  const launcher = (z: number) => {
    // Phase two: a stubby pepperball launcher, both fists on it.
    const d = [1, -0.02], b0 = [fH[2] - 18 - P.rc, fH[3] + 2];
    g.begin(z);
    g.limb(b0[0], b0[1], b0[0] + 34, b0[1] - 1, 4.2, 3.6, RUBBER);
    g.limb(b0[0] + 8, b0[1] - 5, b0[0] + 22, b0[1] - 5.5, 3.6, 3.4, NAVY); // the hopper
    g.blob(b0[0] + 15, b0[1] - 9, 4.6, 4, GLASS);
    g.limb(b0[0] - 2, b0[1] + 1, b0[0] - 9, b0[1] + 6, 2.6, 2.4, RUBBER);
    if (P.fl > 0) {
      const m = [b0[0] + 38, b0[1] - 1];
      for (let k = 0; k < 7; k++) { const an = (k - 3) * 0.32, l = 6 + P.fl * 12 * (k % 2 ? 0.6 : 1); g.line(m[0], m[1], m[0] + Math.cos(an) * l, m[1] + Math.sin(an) * l, { em: k % 2 ? "#ffd25c" : "#fff6c8", air: true }, 2); }
      g.disc(m[0], m[1], 2 + P.fl * 3, { em: "#ffffff", air: true });
      g.lights.push({ x: m[0], y: m[1], z: 22, c: "#ffd060", p: 0.8 * P.fl, r: 80 });
      void d;
    }
  };
  const riotShield = (z: number) => {
    // A clear panel: edge on and narrow in front of him, broad at his side. "POLICE" band across the middle.
    const w = P.sw, h = 64, a = P.sa, c = [P.sx + (P.drop > 0 ? P.drop * -6 : 0), P.sy + bob * 0.5 + P.drop * 34];
    const rot = (x: number, y: number) => [c[0] + x * Math.cos(a + P.drop * 1.3) - y * Math.sin(a + P.drop * 1.3), c[1] + x * Math.sin(a + P.drop * 1.3) + y * Math.cos(a + P.drop * 1.3)];
    g.begin(z);
    g.slab([rot(-w / 2, -h / 2), rot(w / 2, -h / 2 + 2), rot(w / 2, h / 2 - 2), rot(-w / 2, h / 2)], GLASS, 2.2);
    for (let k = 0; k < 4; k++) { const y = -6 + k; const A = rot(-w / 2 + 1, y), B = rot(w / 2 - 1, y); g.line(A[0], A[1], B[0], B[1], { mat: k === 0 || k === 3 ? NAVY : YEL, own: true }); }
    for (let k = 0; k < 7; k++) { const A = rot(-w / 2 + 2 + k * 0.6, -h / 2 + 3 + k * 4), B = rot(-w / 2 + 2 + k * 0.6, -h / 2 + 5 + k * 4); g.line(A[0], A[1], B[0], B[1], { tone: 0.35, own: true }); }
    // the rim
    const corners = [rot(-w / 2, -h / 2), rot(w / 2, -h / 2 + 2), rot(w / 2, h / 2 - 2), rot(-w / 2, h / 2)];
    for (let k = 0; k < 4; k++) { const A = corners[k], B = corners[(k + 1) % 4]; g.line(A[0], A[1], B[0], B[1], { mat: RUBBER, own: true }); }
  };

  // ---- back to front.
  baton(1.5);
  if (P.gas > 0) { g.begin(1.8); g.limb(fH[2] - 2, fH[3] - 7, fH[2] + 3, fH[3] - 15, 3.6, 3.6, CAN); g.rect(fH[2] - 1, fH[3] - 17, 4, 2, { mat: STEEL, make: true }); }
  arm(fS, fH, 2, true);
  leg(9, P.rx, P.ry, 3);
  g.begin(4.5);
  // Body: a vast barrel of a torso in the vest, the silver saddle across his back.
  g.limb(cx - 2, -40 + bob, cx + 2, -78 + bob, 26, 30, FUR, 0.9);
  g.blob(cx - 13, -74 + bob, 24, 20, SILVER, 0.25, 0.85);
  for (let k = 0; k < 40; k++) { const a = rnd(k * 3) * Math.PI * 2, r0 = rnd(k * 7) * 20; g.px(cx - 13 + Math.cos(a) * r0, -74 + bob + Math.sin(a) * r0 * 0.8, { tone: rnd(k * 11) > 0.5 ? 0.12 : -0.14, own: true }); }
  g.begin(5);
  g.limb(cx + 6, -46 + bob, cx + 8, -76 + bob, 17, 20, NAVY, 0.85);
  // The yellow band and its lettering, printed flat on the vest.
  for (let x = Math.round(cx - 12); x <= cx + 27; x++) for (let y = -66; y <= -62; y++) g.px(x, y + bob, { mat: y === -66 || y === -62 ? NAVY : YEL, own: true });
  for (let k = 0; k < 5; k++) g.rect(cx - 2 + k * 5, -65 + bob, 3, 3, { mat: NAVY, own: true });
  // belt with the canisters on it
  g.begin(5.4); g.limb(cx - 18, -42 + bob, cx + 24, -43 + bob, 4.2, 4.2, RUBBER);
  if (!P.gas) for (const x of [-10, -3]) { g.begin(5.6); g.limb(cx + x, -46 + bob, cx + x, -38 + bob, 3, 3, CAN); }
  leg(-9, P.lx, P.ly, 6);
  // Head: helmet over the brow, a deep-set face, the visor.
  const Hx = H[0], Hy = H[1];
  g.begin(7);
  g.limb(cx + 2, -86 + bob, Hx - 2, Hy + 6, 15, 12, FUR); // neck and shoulders hunch
  g.blob(Hx, Hy, 17, 15.5, FUR);
  g.begin(7.4);
  g.blob(Hx + 10, Hy + 7, 13, 10.5, SKIN); // muzzle
  g.blob(Hx + 8, Hy + 1, 10, 6, SKIN, 0, 0.9); // the bare face between brow and muzzle
  g.blob(Hx + 7, Hy - 3, 11, 5, FUR, 0, 0.8); // brow ridge
  { const n = [Hx + 15, Hy + 3]; g.px(n[0], n[1], { tone: -0.5 }); g.px(n[0] + 2, n[1], { tone: -0.5 }); }
  if (P.jaw > 0.5) { const j = Math.min(5, P.jaw); g.rect(Hx + 6, Hy + 9, 11, Math.round(j), { em: "#2a0812" }); for (let k = 0; k < 4; k++) g.px(Hx + 7 + k * 3, Hy + 9, { em: "#f0ecd8" }); g.px(Hx + 7, Hy + 9 + Math.round(j) - 1, { em: "#f0ecd8" }); g.px(Hx + 16, Hy + 9 + Math.round(j) - 1, { em: "#f0ecd8" }); }
  else g.line(Hx + 7, Hy + 10, Hx + 17, Hy + 10, { tone: -0.5 });
  // eyes under the brow: amber, red when he means it
  for (const ex of [Hx + 4, Hx + 12]) { g.rect(ex - 1, Hy - 1, 5, 4, { em: "#0a0a0e" }); g.rect(ex, Hy, 3, 2, { em: rage || zap > 0.6 ? "#ff3a3a" : "#ffb030" }); g.px(ex, Hy, { em: "#ffffff" }); }
  // helmet
  g.begin(8);
  g.blob(Hx - 2, Hy - 12, 15.5, 10, NAVY, 0, 0.95);
  g.limb(Hx - 14, Hy - 6, Hx + 15, Hy - 7, 2.6, 2.6, NAVY); // brim
  g.rect(Hx - 12, Hy - 15, 18, 2, { mat: YEL, own: true });
  // the light on top: red and blue, turning
  { const l = [Hx - 2, Hy - 23], on = Math.round(P.seed + bob) % 2 === 0; g.begin(8.5); g.blob(l[0] - 2, l[1], 2.6, 2.2, g.mat(on ? ["#3a0808", "#6a1010", "#a01818", "#d02a2a", "#ff4a3a", "#ff8a7a", "#ffd0c8"] : ["#08103a", "#10206a", "#1830a0", "#2a48d0", "#3a6aff", "#7a9aff", "#c8d4ff"])); g.blob(l[0] + 3, l[1], 2.6, 2.2, g.mat(on ? ["#08103a", "#10206a", "#1830a0", "#2a48d0", "#3a6aff", "#7a9aff", "#c8d4ff"] : ["#3a0808", "#6a1010", "#a01818", "#d02a2a", "#ff4a3a", "#ff8a7a", "#ffd0c8"]));
    g.lights.push({ x: l[0] + (on ? -2 : 3), y: l[1], z: 30, c: on ? "#ff3a3a" : "#3a6aff", p: 0.5, r: 60 }); }
  // visor: up over the brim, a tinted pane; cracked in phase two
  g.begin(8.8);
  g.slab([[Hx - 6, Hy - 16], [Hx + 17, Hy - 15], [Hx + 18, Hy - 10], [Hx - 5, Hy - 11]], GLASS, 1);
  for (let k = 0; k < 6; k++) g.px(Hx - 3 + k * 2, Hy - 14, { tone: 0.3, own: true });
  if (rage) { g.line(Hx + 4, Hy - 12, Hx + 8, Hy - 8, { em: "#e8f8ff", own: true }); g.line(Hx + 8, Hy - 10, Hx + 14, Hy - 12, { em: "#e8f8ff", own: true }); }
  // ---- the near arm and what it holds
  if (rage && P.gun > 0.5) launcher(9);
  arm(nS, nH, 9.4, false);
  if (shield) riotShield(P.sx > 0 ? 11 : 9.8);
  if (P.drop > 0 && P.drop < 1) riotShield(11);
  if (P.beat > 0) for (let k = 0; k < 8; k++) { const an = (k / 8) * Math.PI * 2, r0 = 14 + P.beat * 8; g.px(cx + 6 + Math.cos(an) * r0, -68 + bob + Math.sin(an) * r0 * 0.7, { em: "#ffffff" + hex2(160 * P.beat), air: true }); }
  // What he throws: the canister in flight, trailing gas.
  if (P.toss > 0) {
    const t = P.toss, x = fH[2] + t * 60, y = fH[3] - 30 * Math.sin(t * Math.PI) - t * 6;
    g.begin(12); g.limb(x - 3, y, x + 3, y - 2, 3.4, 3.4, CAN);
    for (let k = 0; k < 10; k++) g.disc(x - k * 5 - rnd(k + P.seed) * 3, y + Math.sin(k) * 2 + k * 1.5, 1.5 + k * 0.35, { em: "#9af06a" + hex2(150 - k * 12), air: true });
  }
  if (P.dust > 0) for (let k = 0; k < 20; k++) {
    const side = k % 2 ? 1 : -1, d = 18 + (1 - P.dust) * 36 + rnd(k + P.seed * 3) * 36, hgt = rnd(k * 5 + P.seed) * 16 * P.dust + 1, r0 = 1 + rnd(k * 9) * 2.6 * P.dust;
    g.disc(12 + side * d, -hgt, r0, { em: (k % 3 ? "#b8b0a8" : "#e8e0d4") + hex2(Math.min(140, 130 * P.dust + 40)), air: true });
  }
  if (P.rush > 0) for (let k = 0; k < 9; k++) {
    const y = -12 - k * 11 + Math.round(rnd(k + P.seed * 5) * 4), x0 = -40 - rnd(k * 3 + P.seed) * 22, len = 12 + rnd(k * 7 + P.seed) * 24;
    for (let i = 0; i < len; i++) g.px(x0 - i, y, { em: (k % 3 ? "#3a8aff" : "#e0ecff") + hex2(130 * (1 - i / len)), air: true });
  }
  const out = g.render(rage ? "#ff3a3a" : "#3a8aff", rage ? 0.5 : 0.42);
  out.outline("#120e1c");
  return out;
}

export const SILVERBACK: Figure = { base: BASE, switches: ["gun", "gas"], anims: ANIMS, paint, scheme: "moves" };
