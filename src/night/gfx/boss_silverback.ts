// Sergeant Silverback, Riot Squad, as a posed figure (see gfx/bossrig). A gorilla first (owner 17.11.: the upright
// barrel "kacke"): leaning forward onto his knuckles, a vast hunched back in silver, short bent legs, a small head
// thrust forward with a crest, a broad leathery face. Riot gear on top: a domed helmet with a clear face shield,
// shoulder pads, a chest plate with a yellow band, a riot shield strapped to the near forearm, a stun baton.
// Phase two: the shield thrown away, the face shield cracked, the baton crackling, a pepperball launcher. Drawing only.
import type { Pix } from "./pixel";
import { Rig, bend } from "./rig";
import { FW, FH, FCX, FGY, blender, ease, rnd, hex2, type Figure, type Pose } from "./figure";

const BASE: Pose = {
  bob: 0, up: 0, fwd: 0, hx: 0, hy: 0, jaw: 0, // body sink, how upright (0 on the knuckles, 1 standing), lunge, head offset, mouth
  lx: -20, ly: 0, rx: -6, ry: 0, // feet: near and far, x and lift
  nx: 30, ny: -4, // near fist (the shield arm); on the street in the knuckle stance
  fx: 48, fy: -4, ba: -1.35, // far fist and the baton's angle (0 points forward, negative up)
  sh: 0, // shield: 0 strapped along the forearm, 1 swung up in front of him
  zap: 0, gas: 0, gun: 0, fl: 0, rc: 0,
  dust: 0, rush: 0, swing: 0, toss: 0, drop: 0, beat: 0, seed: 0,
};
const mix = blender(BASE, ["gun", "gas"]);

const BRACE: Pose = { up: 0.15, bob: 4, hy: 3, nx: 44, ny: -44, sh: 1, fx: 30, fy: -30, ba: -0.5, lx: -26, rx: -4 };
const BASH: Pose = { ...BRACE, fwd: 10, bob: 3, lx: -34, rx: 6, nx: 54, rush: 1, jaw: 3 };
const LOB: Pose = { up: 0.75, fx: -14, fy: -128, gas: 1, ba: -2.4, nx: 30, ny: -6, hx: -2, hy: -2, jaw: 1 };
const OVERHEAD: Pose = { up: 0.9, fx: 2, fy: -136, ba: -1.9, nx: 34, ny: -40, hy: -3, jaw: 5, zap: 0.4 };
const SLAM: Pose = { up: 0.05, fwd: 6, fx: 62, fy: -10, ba: 0.15, nx: 50, ny: -10, bob: 6, hy: 4, jaw: 5, lx: -26, rx: 0 };
const AIM: Pose = { up: 0.55, gun: 1, fx: 56, fy: -78, nx: 44, ny: -74, lx: -24, rx: -2, bob: 1 };
const POINT: Pose = { up: 0.5, fx: 60, fy: -82, ba: -0.1, zap: 0.5, nx: 30, ny: -6, hx: 2 };
const ROAR: Pose = { up: 1, hy: -4, jaw: 7, nx: 38, ny: -50, fx: 50, fy: -92, ba: -2.2, beat: 0 }; // arms wide, the face free

const ANIMS: Figure["anims"] = {
  idle: { n: 8, fps: 7, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2, b = Math.round(0.7 - 0.7 * Math.cos(p)); return { bob: b, hy: b, ba: -1.35 + 0.05 * Math.sin(p), zap: i === 3 ? 0.25 : 0, jaw: i === 6 ? 1.5 : 0 }; } },
  // Knuckle-walk: the arms swing forward in turn, the body rolls between them.
  walk: { n: 8, fps: 9, loop: true, at: (i) => {
    const p = (i / 8) * Math.PI * 2, s = Math.sin(p), c = Math.cos(p);
    return { nx: 30 + 9 * c, ny: -4 - Math.max(0, s) * 8, fx: 48 - 9 * c, fy: -4 - Math.max(0, -s) * 8, lx: -20 - 7 * c, ly: Math.max(0, -s) * 5, rx: -6 + 7 * c, ry: Math.max(0, s) * 5, bob: Math.round(1 + Math.cos(2 * p)), hx: s * 1.2 };
  } },
  // 0 Shield Bash: he rises onto his legs behind the shield; then all of him behind it.
  wind0: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, BRACE, ease(i / 3)) : { ...BRACE, bob: 4 + (i % 2), seed: i }) },
  go0: { n: 2, fps: 14, loop: true, at: (i) => ({ ...BASH, ry: i ? 0 : 4, ly: i ? 4 : 0, bob: 3 - i, seed: i + 3 }) },
  rel0: { n: 6, fps: 11, at: (i) => mix({ ...BASH, fwd: 4, rush: 0, dust: 1 - i / 5 }, {}, ease(i / 5)) },
  // 1 Tear Gas: up on his legs, a canister off the belt, the arm right back; the lob.
  wind1: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, LOB, ease(i / 4)), gas: i > 1 ? 1 : 0 } : { ...LOB, fy: -128 - (i % 2), seed: i }) },
  rel1: { n: 6, fps: 13, at: (i) => ([
    { up: 0.6, fx: 50, fy: -104, ba: -0.7, hx: 2, toss: 0.25 }, { up: 0.5, fx: 58, fy: -80, ba: -0.3, hx: 3, toss: 0.55, seed: 1 }, { up: 0.35, fx: 54, fy: -54, ba: -0.6, toss: 0.85, seed: 2 },
    { up: 0.2, fx: 50, fy: -30, ba: -1, toss: 1, seed: 3 }, mix({ up: 0.2, fx: 50, fy: -30, ba: -1 }, {}, 0.5), {} ] as Pose[])[i] },
  // 2 Baton Quake: he stands, the baton overhead, the shield before his knees; down onto the street, which jumps.
  wind2: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, OVERHEAD, ease(i / 4)) : { ...OVERHEAD, zap: i % 2 ? 1 : 0.7, fy: -136 - (i % 2), seed: i }) },
  rel2: { n: 7, fps: 14, at: (i) => ([
    { ...SLAM, zap: 1, dust: 1 }, { ...SLAM, zap: 0.8, dust: 0.8, seed: 1 }, { ...SLAM, zap: 0.5, dust: 0.55, bob: 5, seed: 2 }, { ...SLAM, zap: 0.2, dust: 0.3, bob: 4, seed: 3 },
    mix(SLAM, {}, 0.4), mix(SLAM, {}, 0.7), {} ] as Pose[])[i] },
  // 3 Rubber Bullets (phase two): half upright, the launcher in both fists; three bursts.
  wind3: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, AIM, ease(i / 3)) : { ...AIM, rc: i % 2, seed: i }) },
  rel3: { n: 8, fps: 14, loop: true, at: (i) => ({ ...AIM, fl: i % 3 === 0 ? 1 : i % 3 === 1 ? 0.4 : 0, rc: i % 3 === 0 ? 4 : 1, hx: i % 2 ? -1 : 0, seed: i }) },
  // 4 Taser Line (phase two): the baton points down the street and charges; three lines of blue.
  wind4: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, POINT, ease(i / 4)) : { ...POINT, zap: i % 2 ? 1 : 0.75, seed: i }) },
  rel4: { n: 6, fps: 13, at: (i) => ({ ...POINT, zap: 1.2 - i * 0.18, swing: i < 3 ? 1 : 0, rc: i === 0 ? 3 : 0, seed: i }) },
  // 5 Double Baton (phase two): a backhand, a forehand, then straight down the middle.
  wind5: { n: 6, fps: 12, hold: 4, at: (i) => { const W: Pose = { up: 0.7, fx: -16, fy: -110, ba: -2.5, hx: -2, zap: 0.6 }; return i < 4 ? mix({}, W, ease(i / 3)) : { ...W, zap: 0.7 + (i % 2) * 0.3, seed: i }; } },
  rel5: { n: 9, fps: 14, at: (i) => ([
    { up: 0.5, fx: 62, fy: -70, ba: 0.15, zap: 1, swing: 1 }, { up: 0.45, fx: 64, fy: -56, ba: 0.45, zap: 0.7, swing: 0.6, seed: 1 }, { up: 0.6, fx: 40, fy: -100, ba: -1.6, zap: 0.6 },
    { up: 0.85, fx: 12, fy: -128, ba: -1.9, zap: 0.9, seed: 2 }, { ...SLAM, zap: 1, swing: 1, dust: 0.8 }, { ...SLAM, zap: 0.6, dust: 0.5, seed: 3 },
    { ...mix(SLAM, {}, 0.3), dust: 0.2 }, mix(SLAM, {}, 0.6), {} ] as Pose[])[i] },
  // The phase change: he rears up, flings the shield away and beats his chest; the roar.
  shift: { n: 10, fps: 8, hold: 8, at: (i) => ([
    { up: 0.3, bob: 2, nx: 34, ny: -30 }, { up: 0.7, nx: 40, ny: -90, sh: 0.6 }, { up: 0.9, drop: 0.35, nx: 10, ny: -60 }, { up: 1, drop: 0.75, nx: 18, ny: -66, beat: 1, jaw: 3 },
    { up: 1, drop: 1, nx: 40, ny: -58, fx: 26, fy: -72, beat: 0.5, jaw: 4 }, { up: 1, drop: 1, nx: 16, ny: -68, fx: 46, fy: -70, beat: 1, jaw: 5 },
    { ...ROAR, drop: 1 }, { ...ROAR, drop: 1, hy: -5 }, { ...ROAR, drop: 1, seed: 1 }, { ...ROAR, drop: 1, hy: -5, seed: 2 } ] as Pose[])[i] },
};

// His head, drawn by hand (owner 17.11.: faces built up from shapes looked weird). One character per pixel: o outline,
// 1-5 fur, a-f the leathery face from shadow to light, N/M/L/P the riot helmet, Y its badge, K the deep eye sockets,
// I the eyes (amber, red in phase two), m the mouth, n the nostrils, T teeth.
const HEAD = [
  "...........oooooooooo.....................",
  "........oooMMMLLLLLLMooo..................",
  "......ooMMMLLLLPPPPLLLMMoo................",
  ".....oMMMMLLLPPPPPPLLLLMMMo...............",
  "....oMMMMLLLLPPPPPLLLLLMMMNo..............",
  "...oNMMMMLLLLLLLLLLLLLLMMMNo..............",
  "...oNMMMMMLLLLLLLLLLLMMMMoLLLo............",
  "..oNNMMMMMMLLLLLLLLMMMMMoLLLLLo...........",
  "..oNNNMMMMMMMMMMMMMMMMMoMMMMMMMo..........",
  "..oNNNNMMMMMMMMMMMMMMMoMMMMMMMMo..........",
  "..oNNNNNMMMMMMMMMMYMMoNMMMMMMMMo..........",
  ".ooNNNNNNMMMMMMMMMMMoNNNMMMMMMo...........",
  "oPLLLLLLLLLLLLLLLLLLLLLLLLLLLLo...........",
  "oNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNo..........",
  ".o45554443333bbbbbbbbbbbbbbbbbbo..........",
  ".o4554443332bcddddddddddddddddcbo.........",
  "o45554443332bdeeeeeeeeeeeeeeeeedbo........",
  "o4554443332bdeffffffffffffffffeedbo.......",
  "o455444333bbccddddddddddddddddddcbbo......",
  "o45544433baKKKKKbbbbbbKKKKKKKbbbbaao......",
  "o4554433bacKKIwKbccbbKKKIwKKKbcdcbo.......",
  "o455443bacdKKIIKbcddcbKKKIIKKbcdeeco......",
  "o45543bacdddKKKbcdeeddcbKKKKbcdeffeco.....",
  "o4553bacddddddbcdeeeeeedccbbceeeeeeeeco...",
  "o455bacdddddddbcdeeeeeeedcccdfffffffffoo..",
  "o45bacddddddddbcdeeeeeeeedddeffnnnffnnnfo.",
  "o44bacdddddddddbcdeeeeeeeeeeefefnfeefnfe..",
  "o43bacddddddddddbcdddeeeeeeeeddddddddddd..",
  "o43bacddddddddddddccdddddddddddddddddco...",
  "o33bacdddddddddddddddddddddddddddddddco...",
  "o33bacdddddddddddeeeeeeeeeeeeeeeddddcbo...",
  "o32bacdddddddddmmmmmmmmmmmmmmmmmmmddcbo...",
  "o32baccdddddddmdddddddddddddddddddmbbo....",
  ".o2baccccddddddddddddddddddddddddcbbo.....",
  ".o2bbaccccccccccccccccccccccccccbbbo......",
  "..o2bbbbaacccccccccccccccccccbbbbo........",
  "...oo22bbbbbbbbbbbbbbbbbbbbbboooo.........",
  ".....oooo2222bbbbbbbbbbbbooooo............",
  "........ooooooooooooooooo.................",
];
const HEAD_PAL: Record<string, string> = {
  o: "#0a0a10", 1: "#16161e", 2: "#22222c", 3: "#30303c", 4: "#42424e", 5: "#5a5a68",
  a: "#2a1c16", b: "#3c2a20", c: "#523a2c", d: "#6a4c3a", e: "#86644e", f: "#a8846a",
  N: "#0c1426", M: "#1e2e4e", L: "#3e5a88", P: "#6282b0", Y: "#e8c040", K: "#0c0806", w: "#fff4d8", m: "#2a0a0e", T: "#f0ecd8", n: "#140c08",
};
// The mouth opens (jaw 0..7): a dark gap under the lip, a row of teeth, two long fangs.
function headRows(jaw: number): string[] {
  const R = HEAD.map((r) => r.split(""));
  if (jaw > 0.5) {
    const j = Math.round(Math.min(5, jaw * 0.7 + 1));
    for (let y = 31; y < 31 + j; y++) for (let x = 15; x <= 33; x++) R[y][x] = "m";
    for (let x = 16; x <= 32; x += 2) R[31][x] = "T";
    for (const x of [16, 31]) for (let y = 31; y < 31 + Math.min(j, 3); y++) R[y][x] = "T";
    for (let x = 16; x <= 32; x++) R[31 + j][x] = "d";
  }
  return R.map((r) => r.join(""));
}

function paint(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX - 10; g.oy = FGY;
  const FUR = g.mat(["#0c0c12", "#16161e", "#22222c", "#30303c", "#42424e", "#5a5a68", "#7e7e8e"]);
  const SILVER = g.mat(["#30303c", "#464654", "#5e5e6e", "#7a7a8a", "#9898a8", "#b6b6c4", "#d6d6e2"]);
  // The face: dark leathery skin with a warm brown cast, so it reads against the grey fur.
  const SKIN = g.mat(["#1a120e", "#2a1c16", "#3c2a20", "#523a2c", "#6a4c3a", "#86644e", "#a8846a"]);
  const NAVY = g.mat(["#060a16", "#0c1426", "#142038", "#1e2e4e", "#2a4068", "#3e5a88", "#6282b0"], 1.2);
  const YEL = g.mat(["#3a2a06", "#6a4c0c", "#9a7014", "#c8981e", "#e8c030", "#f8dc60", "#fff4b0"]);
  const STEEL = g.mat(["#10121d", "#202537", "#384056", "#545f76", "#7c889e", "#a8b4c6", "#e2ecf4"], 2.5);
  const RUBBER = g.mat(["#050508", "#0c0c12", "#16161e", "#22222c", "#30303c", "#444452", "#62626e"], 1.5);
  const GLASS = g.mat(["#0e2232", "#163a52", "#225a74", "#347c96", "#56a0b8", "#8ccade", "#d8f4ff"], 3);
  const CAN = g.mat(["#1a2a10", "#2a4418", "#3e6222", "#548230", "#70a444", "#98c86a", "#cceaa0"], 1.5);
  const RED = g.mat(["#3a0808", "#6a1010", "#a01818", "#d02a2a", "#ff4a3a", "#ff8a7a", "#ffd0c8"]);
  const BLU = g.mat(["#08103a", "#10206a", "#1830a0", "#2a48d0", "#3a6aff", "#7a9aff", "#c8d4ff"]);
  const up = P.up, bob = P.bob, f = P.fwd;
  const L = (a: number, b: number) => a + (b - a) * up;
  // The skeleton: hips low and back, the shoulders far forward on the knuckles or stacked over the hips upright.
  const hip = [-16 + f * 0.4, -36 + bob * 0.5];
  const sh = [L(12, -2) + f, L(-74, -100) + bob];
  const hd = [L(34, 12) + f + P.hx, L(-80, -118) + bob + P.hy];
  const nS = [sh[0] + L(4, 8), sh[1] + 2], fS = [sh[0] - L(6, 2), sh[1] - 2];
  const nH = bend(nS[0], nS[1], P.nx + f, P.ny, 31, 31, nS[1] > P.ny ? 1 : -1);
  const fH = bend(fS[0], fS[1], P.fx + f, P.fy, 31, 31, P.fy < fS[1] - 10 ? -1 : 1);
  const shield = !rage && P.drop < 1, zap = Math.max(P.zap, rage ? 0.3 : 0);

  const fist = (x: number, y: number, z: number) => { g.begin(z); g.blob(x, y, 7.4, 6.6, SKIN); for (let k = 0; k < 3; k++) g.px(x - 3 + k * 3, y - 4, { tone: 0.16 }); };
  const arm = (S: number[], J: number[], z: number, far: boolean) => {
    g.bias = far ? -0.14 : 0;
    g.begin(z);
    g.limb(S[0], S[1], J[0], J[1], 13, 11, FUR); // the huge upper arm
    g.begin(z + 0.2);
    g.limb(J[0], J[1], J[2], J[3], 11.5, 9, FUR); // forearm, as thick as his leg
    // long hair hanging off the forearm
    for (let k = 0; k < 7; k++) { const t = 0.2 + k * 0.1, x = J[0] + (J[2] - J[0]) * t, y = J[1] + (J[3] - J[1]) * t; g.px(x + 1, y + 10, { tone: -0.2 }); g.px(x + 2, y + 11, { mat: FUR, make: true, tone: -0.15 }); }
    fist(J[2], J[3], z + 0.4);
    // shoulder pad
    g.begin(z + 0.6); g.blob(S[0] + 1, S[1] - 2, 11, 8.5, NAVY, -0.3, 0.8); g.rect(S[0] - 6, S[1] - 1, 12, 1, { tone: -0.25, own: true });
    g.bias = 0;
  };
  const leg = (fx: number, lift: number, z: number, far: boolean) => {
    g.bias = far ? -0.14 : 0;
    const kn = bend(hip[0], hip[1], fx, -6 - lift, 22, 22, -1);
    g.begin(z);
    g.limb(hip[0], hip[1], kn[0], kn[1], 13, 10, NAVY); // thigh in riot trousers
    g.limb(kn[0], kn[1], fx, -7 - lift, 10, 8, NAVY);
    g.begin(z + 0.3);
    g.blob(kn[0] + 2, kn[1], 6.4, 6, RUBBER); // knee pad
    g.limb(fx - 3, -4 - lift, fx + 12, -4 - lift, 5.6, 5, SKIN); // a bare gorilla foot
    g.rect(fx - 8, -1 - lift, 24, 1, { tone: -0.5 });
    g.bias = 0;
  };
  const baton = (z: number) => {
    const a = P.ba, d = [Math.cos(a), Math.sin(a)], b0 = [fH[2] - d[0] * (4 + P.rc), fH[3] - d[1] * (4 + P.rc)], tip = [b0[0] + d[0] * 42, b0[1] + d[1] * 42];
    g.begin(z);
    g.limb(b0[0], b0[1], tip[0], tip[1], 2.8, 2.4, RUBBER);
    g.blob(tip[0], tip[1], 3, 3, STEEL);
    if (zap > 0) {
      for (let k = 0; k < 10; k++) { const an = rnd(k + P.seed * 7) * Math.PI * 2, l = 4 + rnd(k * 3 + P.seed) * 10 * zap; let x = tip[0], y = tip[1]; for (let j = 0; j < 3; j++) { const nx = x + (Math.cos(an + (j - 1) * 0.7) * l) / 3, ny = y + (Math.sin(an + (j - 1) * 0.7) * l) / 3; g.line(x, y, nx, ny, { em: k % 3 ? "#5af0ff" : "#ffffff", air: true }); x = nx; y = ny; } }
      g.disc(tip[0], tip[1], 1.5 + zap * 2, { em: "#e0ffff", make: true, mat: STEEL });
      g.lights.push({ x: tip[0], y: tip[1], z: 24, c: "#5af0ff", p: 0.9 * Math.min(1, zap), r: 70 });
    }
    if (P.swing > 0) for (let k = 0; k < 30; k++) { const an = a - 1.2 + k * 0.04, r0 = 64 + (k % 3); g.px(fS[0] + Math.cos(an) * r0, fS[1] + Math.sin(an) * r0, { em: (k % 2 ? "#5af0ff" : "#e0ffff") + hex2(170 * P.swing * (k / 30)), air: true }); }
  };
  const launcher = (z: number) => {
    const b0 = [fH[2] - 16 - P.rc, fH[3] + 2];
    g.begin(z);
    g.limb(b0[0], b0[1], b0[0] + 36, b0[1] - 1, 4.4, 3.8, RUBBER);
    g.limb(b0[0] + 8, b0[1] - 5, b0[0] + 22, b0[1] - 5.5, 3.6, 3.4, NAVY);
    g.blob(b0[0] + 15, b0[1] - 9, 4.6, 4, GLASS);
    if (P.fl > 0) {
      const m = [b0[0] + 40, b0[1] - 1];
      for (let k = 0; k < 7; k++) { const an = (k - 3) * 0.32, l = 6 + P.fl * 12 * (k % 2 ? 0.6 : 1); g.line(m[0], m[1], m[0] + Math.cos(an) * l, m[1] + Math.sin(an) * l, { em: k % 2 ? "#ffd25c" : "#fff6c8", air: true }, 2); }
      g.disc(m[0], m[1], 2 + P.fl * 3, { em: "#ffffff", air: true });
      g.lights.push({ x: m[0], y: m[1], z: 22, c: "#ffd060", p: 0.8 * P.fl, r: 80 });
    }
  };
  const riotShield = (z: number) => {
    // Strapped along the near forearm; swung up in front of him for the bash; flung away in the phase change.
    const ex = nH[0], ey = nH[1], wx = nH[2], wy = nH[3];
    let c = [(ex + wx) / 2 + 6, (ey + wy) / 2], a = Math.atan2(wy - ey, wx - ex) - Math.PI / 2;
    c = [c[0] + P.sh * 8, c[1] - P.sh * 6]; a = a * (1 - P.sh);
    if (P.drop > 0) { c = [c[0] - P.drop * 40, c[1] + P.drop * 28 - Math.sin(P.drop * Math.PI) * 30]; a += P.drop * 2.4; }
    const w = 13, h = 62, R = (x: number, y: number) => [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
    const pts = [R(-w / 2, -h / 2), R(w / 2, -h / 2 + 3), R(w / 2, h / 2 - 3), R(-w / 2, h / 2)];
    g.begin(z);
    g.slab(pts, GLASS, 2.4);
    for (let k = 0; k < 4; k++) { const A = R(-w / 2 + 1, -8 + k), B = R(w / 2 - 1, -8 + k); g.line(A[0], A[1], B[0], B[1], { mat: k === 0 || k === 3 ? NAVY : YEL, own: true }); }
    for (let k = 0; k < 9; k++) { const A = R(-w / 2 + 2, -h / 2 + 4 + k * 3), B = R(-w / 2 + 3, -h / 2 + 5 + k * 3); g.line(A[0], A[1], B[0], B[1], { tone: 0.35, own: true }); }
    for (let k = 0; k < 4; k++) { const A = pts[k], B = pts[(k + 1) % 4]; g.line(A[0], A[1], B[0], B[1], { mat: RUBBER, own: true }); }
  };

  // ---- back to front: baton and far arm, far leg, the body, the head, near leg, near arm and shield.
  baton(1.5);
  if (P.gas > 0) { g.begin(1.8); g.limb(fH[2] - 2, fH[3] - 7, fH[2] + 3, fH[3] - 15, 3.6, 3.6, CAN); g.rect(fH[2] - 1, fH[3] - 17, 4, 2, { mat: STEEL, make: true }); }
  if (!(rage && P.gun > 0.5)) arm(fS, fH, 2, true);
  leg(P.rx, P.ry, 3, true);
  // The body: hips to shoulders, with a great hump of a back in silver.
  g.begin(4.5);
  g.limb(hip[0], hip[1], sh[0] - 2, sh[1] + 6, 20, 27, FUR, 0.92);
  const back = [L(-8, -12) + f * 0.6, L(-66, -78) + bob];
  g.begin(4.8);
  g.blob(back[0], back[1], 24, 19, SILVER, L(-0.5, -1.2), 0.85);
  for (let k = 0; k < 46; k++) { const an = rnd(k * 3) * Math.PI * 2, r0 = rnd(k * 7) * 20; g.px(back[0] + Math.cos(an) * r0, back[1] + Math.sin(an) * r0 * 0.8, { tone: rnd(k * 11) > 0.5 ? 0.12 : -0.16, own: true }); }
  // Chest plate: navy armour across the front of the chest, the yellow band printed on it.
  const ch = [sh[0] + L(6, 10), sh[1] + L(16, 26)];
  g.begin(5.4);
  g.blob(ch[0], ch[1], 15, 17, NAVY, L(0.5, 0), 0.75);
  for (let y = -3; y <= 1; y++) for (let x = -13; x <= 13; x++) g.px(ch[0] + x, ch[1] + y + x * L(0.35, 0), { mat: y === -3 || y === 1 ? NAVY : YEL, own: true });
  for (let k = 0; k < 4; k++) g.rect(ch[0] - 8 + k * 5, ch[1] - 2 + (-8 + k * 5) * L(0.35, 0), 2, 2, { mat: NAVY, own: true });
  // belt round the middle, the canisters on it
  { const b = [hip[0] + 8, hip[1] - 4]; g.begin(5.6); g.limb(b[0] - 14, b[1] + 2, b[0] + 14, b[1] - 4, 3.6, 3.6, RUBBER); if (!P.gas) for (const x of [-6, 1]) { g.begin(5.7); g.limb(b[0] + x, b[1] - 3, b[0] + x, b[1] + 5, 2.8, 2.8, CAN); } }
  // Head, drawn by hand pixel by pixel (owner 17.11.: faces built up from shapes "never look good"): see HEAD. It sits on
  // the neck and moves with it but never turns or scales.
  const X = hd[0] + 4, Y = hd[1] + 2;
  g.begin(6.5);
  g.limb(sh[0] - 2, sh[1] + 2, X - 5, Y + 3, 15, 12, FUR); // neck lost in the shoulders
  { const ho = [Math.round(X - 16), Math.round(Y - 25)], pal: Record<string, string> = { ...HEAD_PAL, I: rage || zap > 0.6 ? "#ff3a3a" : "#ffb030" };
    const key: Record<string, { em: string; air: boolean }> = {}; for (const k in pal) key[k] = { em: pal[k], air: true };
    g.begin(8); g.stamp(ho[0], ho[1], headRows(P.jaw), key);
    for (const e of [[13, 20], [25, 20]]) g.lights.push({ x: ho[0] + e[0], y: ho[1] + e[1], z: 16, c: pal.I, p: 0.2, r: 18 });
    // the siren on top of the helmet
    const l = [ho[0] + 15, ho[1] - 1], on = Math.round(P.seed + bob) % 2 === 0;
    g.begin(8.5); g.blob(l[0] - 2, l[1], 3.4, 3, on ? RED : BLU); g.blob(l[0] + 3, l[1], 3.4, 3, on ? BLU : RED);
    g.lights.push({ x: l[0] + (on ? -2 : 3), y: l[1], z: 30, c: on ? "#ff3a3a" : "#3a6aff", p: 0.5, r: 60 });
    if (rage) for (const [dx, dy] of [[0, 0], [1, 1], [2, 1], [3, 2], [1, -1], [-1, 1], [-2, 2]]) g.px(ho[0] + 8 + dx, ho[1] + 4 + dy, { em: "#c8d8f0" }); } // a crack in the helmet
  leg(P.lx, P.ly, 9, false);
  if (rage && P.gun > 0.5) launcher(9.2);
  if (rage && P.gun > 0.5) arm(fS, fH, 9.3, true);
  arm(nS, nH, 9.6, false);
  if (shield || (P.drop > 0 && P.drop < 1)) riotShield(P.sh > 0.5 ? 12 : 11);
  if (P.beat > 0) for (let k = 0; k < 10; k++) { const an = (k / 10) * Math.PI * 2, r0 = 16 + P.beat * 9; g.px(ch[0] + Math.cos(an) * r0, ch[1] + Math.sin(an) * r0 * 0.7, { em: "#ffffff" + hex2(170 * P.beat), air: true }); }
  if (P.toss > 0) {
    const t = P.toss, x = fH[2] + t * 60, y = fH[3] - 30 * Math.sin(t * Math.PI) - t * 6;
    g.begin(13); g.limb(x - 3, y, x + 3, y - 2, 3.4, 3.4, CAN);
    for (let k = 0; k < 10; k++) g.disc(x - k * 5 - rnd(k + P.seed) * 3, y + Math.sin(k) * 2 + k * 1.5, 1.5 + k * 0.35, { em: "#9af06a" + hex2(150 - k * 12), air: true });
  }
  if (P.dust > 0) for (let k = 0; k < 20; k++) {
    const side = k % 2 ? 1 : -1, d = 18 + (1 - P.dust) * 36 + rnd(k + P.seed * 3) * 36, hgt = rnd(k * 5 + P.seed) * 16 * P.dust + 1, r0 = 1 + rnd(k * 9) * 2.6 * P.dust;
    g.disc(30 + side * d, -hgt, r0, { em: (k % 3 ? "#b8b0a8" : "#e8e0d4") + hex2(Math.min(140, 130 * P.dust + 40)), air: true });
  }
  if (P.rush > 0) for (let k = 0; k < 9; k++) {
    const y = -12 - k * 11 + Math.round(rnd(k + P.seed * 5) * 4), x0 = -40 - rnd(k * 3 + P.seed) * 22, len = 12 + rnd(k * 7 + P.seed) * 24;
    for (let i = 0; i < len; i++) g.px(x0 - i, y, { em: (k % 3 ? "#3a8aff" : "#e0ecff") + hex2(130 * (1 - i / len)), air: true });
  }
  const out = g.render(rage ? "#ff3a3a" : "#5a9aff", rage ? 0.5 : 0.45);
  out.outline("#120e1c");
  return out;
}

// What his moves throw, laid over the figure rendered in Blender (art/figures/silverback.py), at the same joints.
function fx(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH); g.ox = FCX - 10; g.oy = FGY;
  const CAN = g.mat(["#1a2a10", "#2a4418", "#3e6222", "#548230", "#70a444", "#98c86a", "#cceaa0"], 1.5);
  const L = (a: number, b: number) => a + (b - a) * P.up, f = P.fwd, sh = [L(12, -2) + f, L(-74, -100) + P.bob], fS = [sh[0] - L(6, 2), sh[1] - 2];
  const fH = bend(fS[0], fS[1], P.fx + f, P.fy, 31, 31, P.fy < fS[1] - 10 ? -1 : 1), gun = rage && P.gun > 0.5, zap = Math.max(P.zap, rage ? 0.3 : 0);
  if (!gun) {
    const a = P.ba, d = [Math.cos(a), Math.sin(a)], tip = [fH[2] + d[0] * (38 - P.rc), fH[3] + d[1] * (38 - P.rc)];
    if (zap > 0) {
      for (let k = 0; k < 11; k++) { const an = rnd(k + P.seed * 7) * Math.PI * 2, l = 5 + rnd(k * 3 + P.seed) * 13 * zap; let x = tip[0], y = tip[1]; for (let j = 0; j < 3; j++) { const nx = x + (Math.cos(an + (j - 1) * 0.7) * l) / 3, ny = y + (Math.sin(an + (j - 1) * 0.7) * l) / 3; g.line(x, y, nx, ny, { em: k % 3 ? "#5af0ff" : "#ffffff", air: true }); x = nx; y = ny; } }
      g.disc(tip[0], tip[1], 1.5 + zap * 2.5, { em: "#e0ffff", air: true });
    }
    if (P.swing > 0) for (let k = 0; k < 34; k++) { const an = a - 1.3 + k * 0.04, w = Math.round((k / 34) * 5 * P.swing); for (let i = 0; i <= w; i++) g.px(fS[0] + Math.cos(an) * (69 - i), fS[1] + Math.sin(an) * (69 - i), { em: (i ? "#5af0ff" : "#e0ffff") + hex2(210 * P.swing * (k / 34)), air: true }); }
  } else if (P.fl > 0) {
    const m = [fH[2] + 24 - P.rc, fH[3] + 1];
    for (let k = 0; k < 9; k++) { const an = (k - 4) * 0.28, l = 8 + P.fl * 15 * (k % 2 ? 0.6 : 1); g.line(m[0], m[1], m[0] + Math.cos(an) * l, m[1] + Math.sin(an) * l, { em: k % 2 ? "#ffd25c" : "#fff6c8", air: true }, 2); }
    g.disc(m[0], m[1], 2 + P.fl * 3, { em: "#ffffff", air: true });
  }
  if (P.beat > 0) { const c = [sh[0] + L(6, 10), sh[1] + L(16, 26)]; for (let k = 0; k < 14; k++) { const an = (k / 14) * Math.PI * 2, r0 = 24 + P.beat * 10; g.line(c[0] + Math.cos(an) * r0, c[1] + Math.sin(an) * r0 * 0.7, c[0] + Math.cos(an) * (r0 + 4), c[1] + Math.sin(an) * (r0 + 4) * 0.7, { em: "#ffffff" + hex2(210 * P.beat), air: true }); } }
  if (P.toss > 0) {
    const t = P.toss, x = fH[2] + t * 60, y = fH[3] - 30 * Math.sin(t * Math.PI) - t * 6;
    for (let k = 0; k < 10; k++) g.disc(x - k * 5 - rnd(k + P.seed) * 3, y + Math.sin(k) * 2 + k * 1.5, 1.5 + k * 0.35, { em: "#9af06a" + hex2(170 - k * 14), air: true });
    g.begin(13); g.limb(x - 3, y, x + 3, y - 2, 3.4, 3.4, CAN);
  }
  if (P.dust > 0) for (let k = 0; k < 20; k++) {
    const side = k % 2 ? 1 : -1, d = 18 + (1 - P.dust) * 36 + rnd(k + P.seed * 3) * 36, hgt = rnd(k * 5 + P.seed) * 16 * P.dust + 1, r0 = 1 + rnd(k * 9) * 2.6 * P.dust;
    g.disc(30 + side * d, -hgt, r0, { em: (k % 3 ? "#b8b0a8" : "#e8e0d4") + hex2(Math.min(150, 130 * P.dust + 50)), air: true });
  }
  if (P.rush > 0) for (let k = 0; k < 9; k++) {
    const y = -12 - k * 11 + Math.round(rnd(k + P.seed * 5) * 4), x0 = -44 - rnd(k * 3 + P.seed) * 14, len = 12 + rnd(k * 7 + P.seed) * 24;
    for (let i = 0; i < len; i++) g.px(x0 - i, y, { em: (k % 3 ? "#3a8aff" : "#e0ecff") + hex2(170 * (1 - i / len)), air: true });
  }
  return g.render();
}

export const SILVERBACK: Figure = { base: BASE, switches: ["gun", "gas"], anims: ANIMS, paint, fx, scheme: "moves" };
