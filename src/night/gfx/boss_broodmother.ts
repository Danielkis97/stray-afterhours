// Mother Murk, the First Nest: the guardian that lives only in The Depths. Half lamprey, half brood sac: a neck with a
// round mouth full of rings of teeth rears out of a swollen sac of glowing eggs, two hooked arms, a crown of bone.
// Phase two: the sac splits, the eggs burn red. Rendered in Blender (art/figures/broodmother.py); what is painted here
// is what her moves throw, and a plain stand-in until the sheet is decoded. Drawing only.
import type { Pix } from "./pixel";
import { Rig } from "./rig";
import { FW, FH, FCX, FGY, blender, ease, rnd, hex2, type Figure, type Pose } from "./figure";

const BASE: Pose = {
  bob: 0, lean: 0, rear: 0, hx: 0, hy: 0, hp: 0, jaw: 0.12, // sink, whole neck forward, neck height, head offset and pitch, mouth
  arm: 0, reach: 0, sac: 0, ph: 0, // hooks raised, hooks thrown forward, sac swollen, body ripple
  spit: 0, suck: 0, hatch: 0, dust: 0, rush: 0, brk: 1, blaze: 0, seed: 0,
};
const mix = blender(BASE);
const HEAVE: Pose = { sac: 1, rear: -0.1, hp: -0.25, jaw: 0.35, arm: 0.5, bob: 2 };
const GULP: Pose = { rear: 0.25, hx: -12, hp: -0.35, jaw: 0.25, sac: 0.5, arm: 0.3 };
const HURL: Pose = { hx: 14, hy: 6, hp: 0.12, jaw: 1, arm: 0.2, reach: 0.3 };
const COIL: Pose = { lean: -12, rear: -0.35, hx: -8, jaw: 0.4, arm: 1, bob: 4, hp: -0.1 };
const LUNGE: Pose = { lean: 16, rear: -0.55, hx: 22, hy: 4, jaw: 1, arm: 0.35, reach: 1, bob: 3 };
const CALL: Pose = { rear: 0.45, hp: -0.75, jaw: 1, arm: 1, sac: 1 };
const MAW: Pose = { rear: -0.15, hx: 10, hy: 4, jaw: 1, arm: 0.8, sac: 0.2 };

const seq = (...p: Pose[]) => (i: number) => p[i];
const ANIMS: Figure["anims"] = {
  idle: { n: 8, fps: 6, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2; return { bob: Math.round(0.8 - 0.8 * Math.cos(p)), ph: p, sac: 0.18 - 0.18 * Math.cos(p), hy: Math.round(Math.sin(p) * 1.5), jaw: 0.12 + (i === 5 || i === 6 ? 0.18 : 0), arm: 0.08 + 0.08 * Math.sin(p) }; } },
  walk: { n: 8, fps: 9, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2, s = Math.sin(p); return { lean: 4 + 4 * s, ph: p, bob: Math.round(1 + Math.cos(p)), sac: 0.2 - 0.2 * s, hx: 2 * s, arm: 0.25 + 0.25 * s, reach: 0.25 - 0.25 * s, jaw: 0.2 }; } },
  // 0 Egg Rain: the sac swells, she throws herself up and the clutch goes over the hall.
  wind0: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, HEAVE, ease(i / 3)) : { ...HEAVE, bob: 2 + (i % 2) * 2 }) },
  rel0: { n: 6, fps: 11, at: seq({ rear: 0.6, hp: -0.5, jaw: 0.9, arm: 0.8, hatch: 1 }, { rear: 0.5, hp: -0.4, jaw: 0.8, arm: 0.6, hatch: 0.75, seed: 1 }, { rear: 0.3, jaw: 0.5, arm: 0.4, hatch: 0.5, seed: 2 }, { rear: 0.1, jaw: 0.3, bob: 2, hatch: 0.25, seed: 3 }, { bob: 1 }, {}) },
  // 1 Bile: the neck goes back like a sling, then comes over.
  wind1: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, { ...GULP, spit: 0.7 }, ease(i / 3)) : { ...GULP, spit: i % 2 ? 1 : 0.8, hx: -12 - (i % 2), seed: i }) },
  rel1: { n: 8, fps: 10, at: seq({ ...HURL, spit: 1 }, { ...HURL, spit: 0.6, hy: 8, seed: 1 }, mix(HURL, GULP, 0.6), { ...GULP, spit: 0.9, seed: 2 }, { ...HURL, spit: 1, seed: 3 }, { ...HURL, hy: 8, spit: 0.5, seed: 4 }, mix(HURL, {}, 0.6), {}) },
  // 2 Lunge: coils back over her sac, then the whole neck shoots out with both hooks.
  wind2: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, COIL, ease(i / 3)) : { ...COIL, bob: 4 + (i % 2), seed: i }) },
  go2: { n: 2, fps: 10, loop: true, at: (i) => ({ ...LUNGE, ph: i * 3, rush: 1, seed: i }) },
  rel2: { n: 5, fps: 10, at: (i) => mix({ ...LUNGE, reach: 0.5, dust: 0.8 }, {}, ease(i / 4)) },
  // 3 Brood Call (phase two): straight up, a scream, and what she laid here answers.
  wind3: { n: 6, fps: 11, hold: 4, at: (i) => (i < 4 ? mix({}, { ...CALL, jaw: 0.5 }, ease(i / 3)) : { ...CALL, hy: i % 2 ? -2 : 0 }) },
  rel3: { n: 6, fps: 9, at: seq({ ...CALL, hatch: 1, bob: 2 }, { ...CALL, hatch: 0.8, hy: -3, seed: 1 }, { ...CALL, hatch: 0.6, seed: 2 }, mix(CALL, {}, 0.5), { bob: 1, sac: 0.3 }, {}) },
  // 4 Drain Flood (phase two): down with both hooks, the floor opens in rows.
  wind4: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, { ...CALL, hp: -0.3, reach: 0.2 }, ease(i / 3)) : { ...CALL, hp: -0.3, reach: 0.2, hy: i % 2 ? -2 : 0 }) },
  rel4: { n: 6, fps: 11, at: seq({ rear: -0.5, hx: 12, hy: 6, reach: 1, arm: 0, bob: 6, jaw: 0.8, dust: 1 }, { rear: -0.5, hx: 12, hy: 6, reach: 0.9, bob: 6, jaw: 0.7, dust: 0.75, seed: 1 }, { rear: -0.35, hx: 8, reach: 0.7, bob: 4, jaw: 0.5, dust: 0.5, seed: 2 }, { rear: -0.2, hx: 4, reach: 0.4, bob: 3, dust: 0.25, seed: 3 }, { bob: 1, reach: 0.2 }, {}) },
  // 5 The Drain (phase two): the mouth opens all the way and breathes in, whoever is in front of it included.
  wind5: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, MAW, ease(i / 3)) : { ...MAW, hx: 10 + (i % 2) * 2, suck: 0.4, seed: i }) },
  go5: { n: 4, fps: 12, loop: true, at: (i) => ({ ...MAW, hx: 10 + (i % 2) * 2, sac: 0.2 + (i % 2) * 0.3, suck: 1, seed: i }) },
  rel5: { n: 5, fps: 10, at: seq({ ...MAW, jaw: 0.02, hx: 20, hy: 8, arm: 0.2, reach: 1, dust: 1 }, { ...MAW, jaw: 0.02, hx: 20, hy: 10, arm: 0.2, reach: 1, dust: 0.6, seed: 1 }, mix(MAW, {}, 0.6), { bob: 1, sac: 0.3 }, {}) },
  // The phase change: she folds over the sac, it splits, the scream.
  shift: { n: 10, fps: 8, hold: 8, at: seq({ bob: 3, hp: 0.2, rear: -0.2 }, { bob: 5, hp: 0.4, rear: -0.45, sac: 0.4 }, { bob: 6, hp: 0.4, rear: -0.5, sac: 0.8 }, { bob: 4, rear: -0.2, sac: 1, brk: 0.2, blaze: 0.4, jaw: 0.4, hatch: 1 },
    { ...mix({}, CALL, 0.7), brk: 0.5, blaze: 0.8, hatch: 0.8, seed: 1 }, { ...CALL, brk: 0.8, blaze: 1, hatch: 0.6, seed: 2 }, { ...CALL, blaze: 1, hatch: 0.3, seed: 3 }, { ...CALL, hy: -3, blaze: 1 }, { ...CALL, blaze: 1, seed: 1 }, { ...CALL, hy: -3, blaze: 1, seed: 2 }) },
};

/** Where her head is: the same curve as in broodmother.py. */
const head = (P: Pose): [number, number] => [44 + P.hx + P.lean, -92 - P.rear * 26 + P.hy + P.bob * 0.6];

function paint(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH); g.ox = FCX; g.oy = FGY;
  const HIDE = g.mat(["#06141c", "#0e2a38", "#164456", "#1f6276", "#2f8496", "#5ab4be", "#a8ece8"], 3), SAC = g.mat(["#1c0c12", "#3c1a16", "#64301c", "#8c4a26", "#b06c3a", "#d49a5c", "#f4d49a"], 3), GUM = g.mat(["#30081a", "#5c1028", "#8c1c3c", "#c03058", "#e85a7c", "#ff90a4", "#ffd0d8"], 3), BONE = g.mat(["#4a4034", "#7a6c54", "#a89878", "#d0c29c", "#ece0c0", "#fff6dc", "#ffffff"]);
  const [hx, hy] = head(P), egg = rage ? "#ff5a3a" : "#ffb84a";
  g.begin(1); g.blob(-44, -36 + P.bob, 40 + P.sac * 4, 35 + P.sac * 3, SAC);
  for (let k = 0; k < 9; k++) { const x = -70 + (k % 3) * 24 + (k % 2) * 6, y = -56 + Math.floor(k / 3) * 18; g.begin(2 + k * 0.01); g.disc(x, y, 6 + P.sac, { em: egg }); g.disc(x - 2, y - 2, 2, { em: "#fff0c0" }); }
  g.begin(3); g.limb(-16, -20 + P.bob, 16 + P.lean * 0.5, -22 + P.bob, 18, 17, HIDE); g.limb(16 + P.lean * 0.5, -22 + P.bob, 26 + P.lean * 0.8 + P.hx * 0.4, (hy - 22) / 2, 17, 14, HIDE); g.limb(26 + P.lean * 0.8 + P.hx * 0.4, (hy - 22) / 2, hx - 8, hy, 14, 15, HIDE);
  g.begin(4); g.blob(hx + 4, hy, 13 + P.jaw * 5, 17 + P.jaw * 5, GUM); g.disc(hx + 6, hy, 7 + P.jaw * 5, { em: "#1a0410" });
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; g.line(hx + 6 + Math.cos(a) * (10 + P.jaw * 5), hy + Math.sin(a) * (13 + P.jaw * 5), hx + 6 + Math.cos(a) * (5 + P.jaw * 3), hy + Math.sin(a) * (7 + P.jaw * 3), { mat: BONE }); }
  for (let k = 0; k < 5; k++) g.limb(hx - 12 + k * 4, hy - 14, hx - 18 + k * 6, hy - 28 - (k % 2) * 6, 2, 0.6, BONE);
  g.stamp(Math.round(hx - 10), Math.round(hy - 6), ["oII", "oII"], { o: { em: "#08121a" }, I: { em: rage ? "#ff4a2a" : "#eaff7a" } });
  for (const d of [0, 1]) { const sx = 30 + P.lean + d * 6, ex = sx + 20 + P.reach * 26, ey = -52 - P.arm * 40 + P.reach * 20 + d * 6; g.begin(5 + d); g.limb(sx, -58, ex, ey, 4, 3, HIDE); g.limb(ex, ey, ex + 14, ey + 22 - P.arm * 10, 3, 0.8, BONE); }
  const out = g.render(rage ? "#ff5a3a" : "#5af0d0", 0.4); out.outline("#120e1c"); return out;
}

// What her moves throw, over the rendered figure: bile, eggs in the air, the breath she draws, dust, rush.
function fx(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH); g.ox = FCX; g.oy = FGY;
  const [hx, hy] = head(P), mx = hx + 12, egg = rage ? ["#ff6a3a", "#ffd0a0"] : ["#ffb03a", "#fff0b0"];
  if (P.spit > 0) {
    g.disc(mx, hy, 5 + P.spit * 4, { em: "#3f8f1c", air: true }); g.disc(mx, hy, 3 + P.spit * 3.6, { em: "#9ae83c", air: true }); g.disc(mx - 1.5, hy - 1.5, 1.6 + P.spit, { em: "#f4ffd8", air: true });
    for (let k = 0; k < 12; k++) { const a = rnd(k * 3 + P.seed) * Math.PI * 2, d = 9 + rnd(k + P.seed * 5) * 11 * P.spit; g.rect(mx + Math.cos(a) * d, hy + Math.sin(a) * d, k % 3 ? 1 : 2, k % 3 ? 1 : 2, { em: (k % 2 ? "#9ae83c" : "#e8ffb0") + hex2(220), air: true }); }
  }
  if (P.hatch > 0) for (let k = 0; k < 16; k++) {
    const t = 1 - P.hatch + 0.12, a = -Math.PI * (0.15 + 0.7 * rnd(k * 7)), v = 60 + rnd(k * 3) * 70, x = -44 + Math.cos(a) * v * t, y = -72 + Math.sin(a) * v * t + 70 * t * t;
    if (k % 3 === 0) { g.disc(x, y, 4, { em: "#7a2a10", air: true }); g.disc(x, y, 3, { em: egg[0], air: true }); g.disc(x - 1, y - 1, 1, { em: egg[1], air: true }); } else g.rect(x, y, 2, 2, { em: (k % 2 ? "#9ae83c" : egg[1]) + hex2(240 * P.hatch), air: true });
  }
  if (P.suck > 0) for (let k = 0; k < 34; k++) {
    // Streaks run into the mouth along a cone.
    const q = (rnd(k * 5) + P.seed * 0.23) % 1, d = 14 + (1 - q) * 62, a = (rnd(k * 11) - 0.5) * 1.5, x = mx + Math.cos(a) * d, y = hy + Math.sin(a) * d * 0.95, l = 4 + (1 - q) * 9;
    g.line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, { em: (k % 3 ? "#8af4e4" : "#ffffff") + hex2(230 * P.suck * (0.35 + q * 0.65)), air: true }, k % 5 ? 1 : 2);
  }
  const bl = Math.max(P.blaze, rage ? 0.6 : 0);
  if (bl > 0) for (let k = 0; k < 14; k++) { const q = (rnd(k * 9) + P.seed * 0.31 + P.ph * 0.16) % 1; g.rect(-74 + rnd(k * 4) * 62, -40 - q * 56, k % 4 ? 1 : 2, k % 4 ? 1 : 2, { em: (k % 2 ? "#ff7a3a" : "#ffe08a") + hex2(230 * (1 - q) * bl), air: true }); }
  if (P.dust > 0) for (let k = 0; k < 26; k++) { const side = k % 2 ? 1 : -1, d = 16 + (1 - P.dust) * 34 + rnd(k + P.seed * 3) * 34; g.disc(30 + side * d, -(rnd(k * 5 + P.seed) * 14 * P.dust + 1), 1 + rnd(k * 9) * 2.8 * P.dust, { em: (k % 3 ? "#8ab8a8" : "#dff4e8") + hex2(Math.min(170, 150 * P.dust + 40)), air: true }); }
  if (P.rush > 0) for (let k = 0; k < 10; k++) { const y = -8 - k * 9 + Math.round(rnd(k + P.seed * 5) * 4), x0 = -66 - rnd(k * 3 + P.seed) * 22, len = 12 + rnd(k * 7 + P.seed) * 24; for (let i = 0; i < len; i++) g.px(x0 - i, y, { em: (k % 3 ? "#5af0d0" : "#e0fff8") + hex2(150 * (1 - i / len)), air: true }); }
  return g.render("#5af0d0", 0.2);
}

export const BROODMOTHER: Figure = { base: BASE, anims: ANIMS, paint, fx, scheme: "moves" };
