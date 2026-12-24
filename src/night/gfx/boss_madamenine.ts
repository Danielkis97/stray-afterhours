// Madame Nine, the Ghost Cat, as a posed figure (see gfx/bossrig): a spectral fortune teller. A slender lavender cat
// floating upright, her lower body trailing off into mist, a plum shawl with a gold fringe, a black lace veil over
// the lower face hung from gold chains with little coins, a crystal ball between her paws, and nine tails fanned out
// behind her, every tip burning with a small green spirit flame. Phase two: the veil burned away and the face a
// skull of light, the tails burning blue. Drawing only.
import type { Pix } from "./pixel";
import { Rig, bend } from "./rig";
import { FW, FH, FCX, FGY, blender, ease, rnd, hex2, type Figure, type Pose } from "./figure";

const BASE: Pose = {
  bob: 0, lean: 0, hp: 0, jaw: 0, hem: 0, // float height, body pitch (forward positive), head pitch, mouth, mist streaming back
  nx: 16, ny: -66, fx: 26, fy: -70, // near and far paw, in body space
  bx: 22, by: -60, ball: 1, glow: 0.3, // the crystal ball: where, how much of it (0 gone), how bright
  tf: 1, tl: 0, tw: 0, // tails: spread, lift, sway phase
  fade: 0, claw: 0, wave: 0, ring: 0, lives: 0, curse: 0, seance: 0, // vanishing, and what she casts
  veil: 0, blaze: 0, seed: 0, // 0 veil on, 1 burned away; the eyes
};
const mix = blender(BASE);

const HOLD: Pose = {}; // the ball held at the lap
const CROUCH: Pose = { lean: 0.28, bob: 4, nx: -6, ny: -100, hp: 0.15, jaw: 0.5, tf: 0.8, tl: -0.2 };
const RAISE: Pose = { lean: -0.12, bob: -6, nx: 14, ny: -126, fx: 26, fy: -128, bx: 22, by: -134, glow: 1, hp: -0.25, tl: 0.3 };
const THRUST: Pose = { lean: 0.18, nx: 36, ny: -88, fx: 42, fy: -92, bx: 46, by: -90, glow: 0.9, hp: 0.05, jaw: 0.6 };
const SPREAD: Pose = { lean: -0.06, bob: -4, nx: 38, ny: -112, fx: -16, fy: -114, bx: 24, by: -66, tf: 1.25, tl: 0.25, hp: -0.1 };
const FLARE: Pose = { lean: -0.16, bob: -5, tf: 1.6, tl: 0.7, jaw: 0.8, hp: -0.25, nx: 6, ny: -78, fx: 30, fy: -84 };
const POINT: Pose = { lean: 0.12, nx: 46, ny: -102, hp: 0.1, blaze: 0.6, fx: 22, fy: -70, bx: 20, by: -62 };
const SEANCE: Pose = { bob: -12, lean: -0.05, nx: 14, ny: -82, fx: 30, fy: -84, bx: 22, by: -70, glow: 1, hp: 0.2, tf: 1.2, tl: 0.2 };

const ANIMS: Figure["anims"] = {
  idle: { n: 8, fps: 8, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2; return { bob: Math.round(-2.4 * Math.sin(p)), tw: p, glow: 0.3 + 0.2 * Math.sin(p * 2), seed: i }; } },
  walk: { n: 8, fps: 10, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2; return { bob: Math.round(-2 * Math.sin(p)), lean: 0.14, hem: 1, tw: p * 1.5, tf: 0.8, tl: -0.15, seed: i }; } },
  // 0 Blink Claws: she crouches, draws the near paw back, and fades out; she comes back beside you mid-swipe.
  wind0: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, CROUCH, ease(i / 4)), fade: i < 3 ? 0 : (i - 2) * 0.25 } : { ...CROUCH, fade: 0.7 + (i % 2) * 0.12, seed: i }) },
  rel0: { n: 7, fps: 14, at: (i) => ([
    { ...CROUCH, fade: 0.5, nx: 44, ny: -64, claw: 1 }, { ...CROUCH, fade: 0.2, nx: 46, ny: -58, claw: 0.85, seed: 1 }, { ...mix(CROUCH, {}, 0.3), nx: 40, ny: -56, claw: 0.6, seed: 2 },
    { ...mix(CROUCH, {}, 0.55), claw: 0.35, seed: 3 }, { ...mix(CROUCH, {}, 0.8), claw: 0.12 }, mix(CROUCH, {}, 0.92), {} ] as Pose[])[i] },
  // 1 Soul Waves: the ball goes up over her head and fills with light; she throws it forward and the waves roll out.
  wind1: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, RAISE, ease(i / 4)) : { ...RAISE, glow: 1, by: -134 - (i % 2), seed: i }) },
  rel1: { n: 7, fps: 13, at: (i) => ([
    { ...THRUST, wave: 1 }, { ...THRUST, wave: 0.8, seed: 1 }, { ...THRUST, wave: 0.6, seed: 2 }, { ...mix(THRUST, {}, 0.3), wave: 0.4, seed: 3 },
    { ...mix(THRUST, {}, 0.55), wave: 0.2 }, mix(THRUST, {}, 0.82), {} ] as Pose[])[i] },
  // 2 Phantom Ring: the arms go wide, the ball hangs in the air by itself, spirit flames rise round her.
  wind2: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, SPREAD, ease(i / 4)), ring: 0.5 * ease(i / 4) } : { ...SPREAD, ring: 0.55 + (i % 2) * 0.08, seed: i }) },
  rel2: { n: 7, fps: 12, at: (i) => ({ ...mix(SPREAD, {}, i < 3 ? 0 : ease((i - 2) / 4)), ring: i < 3 ? 1 : Math.max(0, 1 - (i - 2) / 4), seed: i }) },
  // 3 Nine Lives (phase two): the nine tails flare out and every flame burns up; then they whip.
  wind3: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, FLARE, ease(i / 4)), lives: 0.6 * ease(i / 4) } : { ...FLARE, lives: 0.7 + (i % 2) * 0.1, tw: i * 0.4, seed: i }) },
  rel3: { n: 8, fps: 13, at: (i) => ({ ...mix(FLARE, {}, i < 3 ? 0 : ease((i - 2) / 5)), lives: i < 3 ? 1 : Math.max(0, 1 - (i - 2) / 5), tw: 2 + i * 0.7, seed: i }) },
  // 4 Curse: she points one claw at you; a sigil burns into the air.
  wind4: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? { ...mix({}, POINT, ease(i / 3)), curse: 0.5 * ease(i / 3) } : { ...POINT, curse: 0.55 + (i % 2) * 0.1, seed: i }) },
  rel4: { n: 7, fps: 13, at: (i) => ({ ...mix(POINT, {}, i < 3 ? 0 : ease((i - 2) / 4)), curse: i < 2 ? 1 : Math.max(0, 1 - (i - 1) / 5), seed: i }) },
  // 5 Seance (phase two): she rises with both paws over the ball; spirits come up out of the ground.
  wind5: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, SEANCE, ease(i / 4)), seance: 0.5 * ease(i / 4) } : { ...SEANCE, seance: 0.6 + (i % 2) * 0.08, bob: -12 - (i % 2), seed: i }) },
  rel5: { n: 8, fps: 12, at: (i) => ({ ...mix(SEANCE, {}, i < 4 ? 0 : ease((i - 3) / 4)), seance: i < 3 ? 1 : Math.max(0, 1 - (i - 2) / 5), seed: i }) },
  // The phase change: the veil catches and burns away; the face beneath is a skull of light; the shriek.
  shift: { n: 10, fps: 8, hold: 8, at: (i) => ([
    { hp: 0.25, lean: 0.1, bob: 2 }, { hp: 0.3, lean: 0.12, bob: 3, veil: 0.15 }, { hp: 0.2, veil: 0.35, blaze: 0.3, tl: 0.2 },
    { hp: 0.05, veil: 0.6, blaze: 0.6, tf: 1.3, tl: 0.4 }, { ...mix({}, FLARE, 0.7), veil: 0.85, blaze: 0.8 },
    { ...FLARE, veil: 1, blaze: 1, jaw: 1 }, { ...FLARE, veil: 1, blaze: 1, jaw: 1, hp: -0.32, seed: 1 }, { ...FLARE, veil: 1, blaze: 1, jaw: 1, seed: 2 },
    { ...FLARE, veil: 1, blaze: 1, jaw: 1, hp: -0.3, seed: 3 }, { ...FLARE, veil: 1, blaze: 1, jaw: 0.8, seed: 4 } ] as Pose[])[i] },
};

// Her head, drawn by hand pixel by pixel (owner 17.11.: heads built up from shapes "never look good"). One character
// per pixel: o outline, a-f fur from shadow to light, p/q inside the ears, K eye line, G/L/W the eyes, n/N/q the nose,
// Y/y/Z gold coins, J/j the stone. The veil and the phase-two face are laid over it by rule in headRows().
const HEAD = [
  "..................o.............",
  ".....o...........ofo............",
  ".....oo.........ofeo............",
  "....ofo.........ofeeo...........",
  "....oeo........ofpeeo...........",
  "...ofeo........ofppedo..........",
  "...ofqeo......ofpppedo..........",
  "...oeqqeo.....oepppqddo.........",
  "...oeqqqeo...oepppqqddo.........",
  "..ofeqqqeeoooeeppqqqddo.........",
  "..ofeeqqeeeeeeeeqqqdddco........",
  "..ofeeeeeffffeeeeeddddco........",
  ".ofeeeefffffffeeeeedddcco.......",
  ".ofeeefffffffffeeeeeddddco......",
  ".ofeYYZYYYZYYJYYZYYYZYdddco.....",
  ".ofeyYyyYyyYjjYyyYyyYyyddco.....",
  ".ofeeeeffffffeJeeeeeeeeddcco....",
  "ofeeeKKfffffffeeeeKKKKeedddco...",
  "ofeeKKKKKffffffeeKKKKKKKKdddco..",
  "ofeeKLWKLKfffffeKLLWKLLLKKddco..",
  "ofeeeKGKGKffffffKGGGKGGGKdddco..",
  "ofeeeeKKKeeffffeeKGGKGGKddddcco.",
  ".ofeeeeeeeeeeeeeedKKKKKddddnnnoo",
  "ofeeeeeeeeeeeeeeeeddddddddddqNqo",
  "fofeeeeeeeeeeeddddddddcccdddKdo.",
  "ofeeeeeeeeeeeeddddddddcccKcccKo.",
  "fofeeeeeeeeeeeddddddddccccccco..",
  "ofeeeeeeeedeeeddddddddcccccco...",
  ".ofeeeeeeddeeeddddddddccccco....",
  "ofeeeeeeddddeeddddddddcccco.....",
  ".oeeeeedddddceddddddddcco.......",
  "..ooeeddddcccbddddddddo.........",
  "....oodddcccbbbbbooooo..........",
  "......oooooooooo................",
];
// Where things sit in HEAD: the skull's middle (tied to the neck), the pupils, the muzzle tip.
const HEAD_MID = [15, 24], EYE_N = [21, 20], EYE_F = [7, 20], SNOUT = [29, 23];
const DARKER: Record<string, string> = { f: "e", e: "d", d: "c", c: "b", b: "a", a: "a", n: "q", q: "N" };
function headRows(veil: number, rage: boolean, jaw: number): string[] {
  const R = HEAD.map((r) => r.split(""));
  const set = (x: number, y: number, ch: string) => { if (R[y] && x >= 0 && x < R[y].length) R[y][x] = ch; };
  if (rage) {
    // the true face: the front of the face a pale skull of light (S bone, s its shade), the jaw hanging open, fangs
    for (let y = 16; y < 31; y++) for (let x = 4; x < 30; x++) { const ch = R[y][x], fx = (x - 17) / 13, fy = (y - 22) / 8; if (fx * fx + fy * fy > 1) continue; if (ch === "f" || ch === "e") R[y][x] = "S"; else if (ch === "d" || ch === "c") R[y][x] = "s"; }
    const open = 1 + Math.round(jaw * 3);
    for (let y = 24; y < 25 + open; y++) for (let x = 18; x <= 28; x++) set(x, y, "K");
    for (let x = 19; x <= 27; x += 2) { set(x, 24, "T"); set(x, 24 + open, "T"); }
    set(19, 25, "T"); set(27, 25, "T");
  } else if (veil < 1) {
    // the veil: sheer lace, the face showing through every other pixel, a row of coins on top, a scalloped hem; it
    // burns away from the hem up (veil 0..1), the burning edge glowing
    const span = [[14, 30], [13, 30], [13, 29], [13, 28], [14, 27], [15, 25]], last = 29 - Math.round(veil * 6);
    for (let y = 24; y <= 29; y++) { if (y > last) continue; const [l, r] = span[y - 24]; for (let x = l; x <= r; x++) { const ch = R[y][x]; if (ch === "o" || ch === ".") continue; if (y === 29 && x % 4 > 1) continue; R[y][x] = y === last && veil > 0 ? (x % 2 ? "E" : "F") : (x + y) % 2 === 0 ? "V" : (DARKER[ch] ?? ch); } }
    for (let x = 14; x <= 28; x += 2) set(x, 23, x % 4 === 2 ? "Z" : "Y");
  }
  return R.map((r) => r.join(""));
}
const HEAD_PAL = {
  calm: { a: "#2a2654", b: "#3e3878", c: "#56509e", d: "#7a74c4", e: "#a8a4e4", f: "#dedcff", G: "#a8f04a", L: "#e4ffa8" },
  rage: { a: "#0c1430", b: "#1e3474", c: "#2c4c9c", d: "#4870c8", e: "#7ca4ec", f: "#c8e0ff", G: "#5af0ff", L: "#c8faff" },
  both: { o: "#120e24", p: "#f4a8c8", q: "#c0628e", K: "#0c0818", W: "#ffffff", n: "#f4a0c0", N: "#a03a6a", Y: "#e8b83a", y: "#9a5e18", Z: "#fff2a0", J: "#5af0ff", j: "#2a8aa8", V: "#4a3a78", S: "#e8f4ff", s: "#9cc4ec", T: "#ffffff", E: "#ff8a3a", F: "#fff0a0" },
};

/** live: only what moves over the body rendered in Blender (art/figures/madamenine.py): flames, waves, sigils, sparks. */
function paint(P: Pose, rage: boolean, live = false): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX; g.oy = FGY - 6;
  const SPIRIT = g.mat(rage ? ["#0c1430", "#14224e", "#1e3474", "#2c4c9c", "#4870c8", "#7ca4ec", "#c8e0ff"] : ["#1c1838", "#2a2654", "#3e3878", "#56509e", "#7a74c4", "#a8a4e4", "#dedcff"]);
  const PALE = g.mat(rage ? ["#2a3c6a", "#3c5488", "#5070a8", "#6c90c8", "#8eb2e0", "#b8d4f4", "#ecf6ff"] : ["#46406e", "#5c568c", "#7670ac", "#928cc8", "#b0aade", "#d0ccf0", "#f2f0ff"]);
  const SHAWL = g.mat(["#14081e", "#220e30", "#341646", "#4a205e", "#622c78", "#7e4094", "#a464b4"]);
  const GOLD = g.mat(["#3a1e10", "#6a3a14", "#9a5e18", "#c88a22", "#e8b83a", "#f8dc6c", "#fff6b8"], 2.5);
  const LACE = g.mat(["#06040c", "#0c0816", "#140e22", "#1c1630", "#261e3e", "#32284e", "#443a64"]);
  const PINK = g.mat(["#4a1838", "#6e2450", "#963468", "#bc4a80", "#da6c9c", "#ee96bc", "#fcc4da"]);
  const GLASS = g.mat(["#08182a", "#0e2a46", "#164266", "#22608a", "#3a86ae", "#72b8d8", "#dcf6ff"], 3);
  const VELVET = g.mat(["#200410", "#3a0818", "#580e22", "#7a162e", "#9c223c", "#bc3a52", "#de6a7c"]);
  const flame = rage ? ["#ffffff", "#c8f4ff", "#5af0ff", "#2a8aff"] : ["#ffffff", "#f0ffd0", "#c8ff6a", "#5ad87a"];
  const veil = Math.max(P.veil, rage ? 1 : 0), blaze = Math.max(P.blaze, rage ? 0.7 : 0);
  const C = [0, -50], ct = Math.cos(P.lean), st = Math.sin(P.lean);
  const rot = (x: number, y: number, cx: number, cy: number, a: number) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; };
  // Whole body: she pitches round the hips and floats up and down; the head turns on the neck.
  const F = (x: number, y: number) => { const dx = x - C[0], dy = y - C[1]; return [C[0] + dx * ct - dy * st, C[1] + dx * st + dy * ct + P.bob]; };
  const Hd = (x: number, y: number) => { const p = rot(x, y, 8, -100, P.hp); return F(p[0], p[1]); };
  const blobT = (T: (x: number, y: number) => number[], x: number, y: number, rx: number, ry: number, m: number, round = 1) => { const a = T(x, y); g.blob(a[0], a[1], rx, ry, m, P.lean, round); };
  const limbT = (T: (x: number, y: number) => number[], x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, m: number) => { const a = T(x0, y0), b = T(x1, y1); g.limb(a[0], a[1], b[0], b[1], r0, r1, m); };
  const slabT = (T: (x: number, y: number) => number[], pts: number[][], m: number, bevel = 1.2) => g.slab(pts.map(([x, y]) => T(x, y)), m, bevel);
  const fl = (x: number, y: number, s: number, k: number) => {
    // a spirit flame: a teardrop licking upward, a hot pale core inside a coloured body and a darker fringe
    const n = Math.round(7 + s * 7), w0 = 2 + s * 1.8;
    for (let j = 0; j < n; j++) {
      const t = j / n, w = Math.max(0, Math.round(w0 * Math.sin(Math.PI * Math.min(1, 0.35 + t * 0.9)) * (1 - t * 0.55)));
      const dx = Math.sin(P.seed * 1.7 + k + j * 0.5) * t * 2.2;
      for (let q = -w; q <= w; q++) {
        const e = Math.abs(q) / (w + 0.5), c = e > 0.75 ? 3 : e > 0.35 || t > 0.7 ? 2 : t < 0.3 ? 0 : 1;
        g.px(x + dx + q, y - 1 - j, { em: flame[c] + hex2(255 * (1 - t * 0.6)), air: true });
      }
    }
  };


  // ---- the nine tails, fanned out behind her like a kitsune's: bushy, S-curved, pale at the tips, a flame on each.
  // Each is a dense run of small blobs along its curve, so it reads as one smooth form.
  const tips: number[][] = [];
  const order = [0, 8, 1, 7, 2, 6, 3, 5, 4]; // outer ones first, the middle one on top
  for (const k of order) {
    const a0 = -2.3 + (k - 4) * 0.2 * P.tf - P.tl * 0.3, far = k % 2 === 1, len = 54 + (4 - Math.abs(k - 4)) * 3, n = 36;
    let [x, y] = F(-10, -56), a = a0;
    g.bias = far ? -0.08 : 0.04;
    g.begin(1); // one depth for all nine, so they do not cast shadows on each other
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      a += (Math.sin(P.tw + k * 0.8 + t * 4) * 0.03 + (t > 0.45 ? 0.022 : -0.012)) * (k < 4 ? -1 : 1) * (k === 4 ? 0 : 1);
      const r = 2.6 + 3.4 * Math.sin(Math.PI * Math.pow(t, 0.75));
      if (!live) g.blob(x, y, r, r * 0.92, t > 0.8 ? PALE : SPIRIT);
      x += Math.cos(a) * len / n; y += Math.sin(a) * len / n;
    }
    tips.push([x, y, k]);
  }
  g.bias = 0;
  // ---- the mist she floats on: one tapering, swaying trail under the body (made see-through after the render).
  g.begin(2);
  if (!live) for (let i = 0; i <= 34; i++) { const t = i / 34, a = F(-1 - t * t * 16 - P.hem * t * 12 + Math.sin(P.seed * 0.8 + t * 5) * 2 * t, -52 + t * 44 - t * t * 8), r = 15 * Math.pow(1 - t, 1.3) + 0.8; g.blob(a[0], a[1], r, r * 0.8, SPIRIT, 0, 0.7); }
  // ---- the far arm behind the body.
  const arm = (sx: number, sy: number, hx: number, hy: number, z: number, far: boolean) => {
    if (live) return;
    const s = F(sx, sy), h = F(hx, hy), [ex, ey] = bend(s[0], s[1], h[0], h[1], 19, 19, far ? 1 : 1);
    g.bias = far ? -0.16 : 0; g.begin(z);
    g.limb(s[0], s[1], ex, ey, 4.6, 3.8, SPIRIT); g.limb(ex, ey, h[0], h[1], 3.6, 3.2, SPIRIT);
    { const t = 0.7, bx = ex + (h[0] - ex) * t, by = ey + (h[1] - ey) * t; g.begin(z + 0.1); g.limb(bx - (h[0] - ex) * 0.06, by - (h[1] - ey) * 0.06, bx + (h[0] - ex) * 0.06, by + (h[1] - ey) * 0.06, 4, 4, GOLD); } // a bangle
    g.begin(z + 0.2); g.blob(h[0], h[1], 4.4, 3.8, PALE); // the paw
    for (let j = 0; j < 3; j++) g.px(h[0] + 3, h[1] - 2 + j * 2, { tone: -0.25, own: true });
    g.bias = 0;
  };
  arm(-2, -94, P.fx, P.fy, 3, true);
  // ---- the body: a slender seated cat, the chest up and out, the pale ruff down the front.
  if (!live) {
  g.begin(5);
  blobT(F, 0, -62, 16, 15, SPIRIT);
  for (let i = 0; i <= 8; i++) { const t = i / 8; blobT(F, 1 + t * 6, -66 - t * 26, 13 - t * 2.5, 12, SPIRIT); }
  g.begin(5.3);
  for (let i = 0; i <= 6; i++) { const t = i / 6; blobT(F, 10 + t * 4, -72 - t * 22, 6 + t * 2, 7, PALE, 0.8); }
  }
  // ---- the crystal ball, between the paws.
  const ballAt = F(P.bx, P.by), br = 9 * P.ball;
  if (P.ball > 0.05) {
    g.begin(6.5);
    if (!live) g.blob(ballAt[0], ballAt[1], br, br, GLASS);
    for (let k = 0; k < (live ? 7 : 14); k++) { const a = P.seed * 0.8 + k * 0.9, r = br * (0.2 + rnd(k * 3) * 0.6); g.px(ballAt[0] + Math.cos(a) * r, ballAt[1] + Math.sin(a) * r * 0.8, { em: (k % 3 ? flame[2] : "#ffffff") + hex2(120 + 120 * P.glow), own: !live, air: live }); }
    g.lights.push({ x: ballAt[0], y: ballAt[1], z: 20, c: flame[2], p: 0.25 + 0.6 * P.glow, r: 50 + 30 * P.glow });
    // a little gold stand under it while it sits at the lap
    if (!live && P.by > -72 && P.by < -50) { g.begin(6.3); g.limb(ballAt[0] - 6, ballAt[1] + br - 1, ballAt[0] + 6, ballAt[1] + br - 1, 2, 2, GOLD); }
  }
  // ---- the shawl: draped over the shoulders and down the back to a point, a gold fringe on its lower edges.
  if (!live) {
  g.begin(7);
  slabT(F, [[-10, -102], [6, -101], [2, -86], [-12, -64], [-15, -80]], SHAWL, 2.2);
  for (const [a, b] of [[[2, -86], [-12, -64]], [[-12, -64], [-15, -80]]]) for (let k = 0; k <= 9; k++) { const t = k / 9, p = F(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); g.line(p[0], p[1], p[0] - 1 + Math.sin(P.seed + k) * 0.7, p[1] + 3, { mat: GOLD, make: true }); }
  for (let k = 0; k < 4; k++) { const p = F(-12 + k * 3, -94 + k * 5); g.px(p[0], p[1], { tone: -0.25, own: true }); g.px(p[0] + 1, p[1] + 2, { tone: -0.25, own: true }); } // a fold
  // the velvet collar with a gold bell
  g.begin(7.3);
  limbT(F, -2, -99, 17, -101, 2.4, 2.4, VELVET);
  g.begin(7.5); blobT(F, 15, -97, 3, 3, GOLD); { const b = F(15, -96); g.px(b[0], b[1] + 1, { em: "#5a3a10" }); }
  }
  // ---- the head: drawn by hand (HEAD), placed on the neck; it moves with the head but never turns or scales.
  const hm = Hd(12, -112), ho = [Math.round(hm[0] - HEAD_MID[0]), Math.round(hm[1] - HEAD_MID[1])];
  const at = (q: number[]) => [ho[0] + q[0], ho[1] + q[1]];
  { const pal: Record<string, string> = { ...HEAD_PAL.both, ...(rage || veil >= 1 && blaze > 0.5 ? HEAD_PAL.rage : HEAD_PAL.calm) };
    if (blaze > 0.5) { pal.G = HEAD_PAL.rage.G; pal.L = HEAD_PAL.rage.L; }
    const key: Record<string, { em: string; air: boolean }> = {}; for (const k in pal) key[k] = { em: pal[k], air: true };
    g.begin(8); if (!live) g.stamp(ho[0], ho[1], headRows(veil, veil >= 1, P.jaw), key); }
  const hb = F(12, -113), eyes = live ? [[hb[0] + 0.7, hb[1] + 2.3], [hb[0] + 12.1, hb[1] + 0.8]] : [at(EYE_N), at(EYE_F)];
  for (const e of eyes) g.lights.push({ x: e[0], y: e[1], z: 16, c: blaze > 0.5 ? "#5af0ff" : "#a8f04a", p: 0.25, r: 22 });
  { const j = at([14, 14]); g.lights.push({ x: j[0], y: j[1], z: 16, c: "#5af0ff", p: 0.25, r: 20 }); } // the stone
  // whiskers: long, pale, out of the muzzle past the veil
  if (!live) for (const [dy, ang] of [[0, -0.18], [2, 0.04], [4, 0.24]]) { const s0 = at([SNOUT[0] - 2, SNOUT[1] + dy]); for (let j = 0; j < 14; j++) g.px(s0[0] + 2 + j, s0[1] + j * ang, { em: "#e8e4ff" + hex2(220 - j * 12), air: true }); }
  if (veil > 0 && veil < 1) for (let k = 0; k < (live ? 16 : 8); k++) { const a = live ? [hb[0] - 17 + k * 2.2, hb[1] + 4 - veil * 14 + rnd(k * 9) * 8] : at([15 + k * 2, 27 - veil * 5]); g.px(a[0], a[1] - 2 - rnd(k * 5 + P.seed) * 6, { em: "#ffb04a" + hex2(170), air: true }); } // embers off the burning veil
  if (blaze > 0) for (const [k, e] of eyes.entries()) for (let j = 0; j < 6; j++) g.px(e[0] - 2 - j * 1.6 + rnd(P.seed + j + k) * 2, e[1] - 2 - j * 1.3, { em: (j < 2 ? "#e0ffff" : "#5af0ff") + hex2(220 * blaze - j * 30), air: true });
  // ---- the near arm in front, holding the ball or reaching.
  arm(8, -90, P.nx, P.ny, 10, false);

  // ---- tip flames.
  for (const [x, y, k] of tips) { if (live && Math.hypot(x - hb[0], y - hb[1]) < 27) continue; /* a tail behind the head burns behind it */ fl(x, y, 0.55 + P.lives * 1.2 + (rage ? 0.5 : 0), k); if (P.lives > 0.3) g.lights.push({ x, y, z: 10, c: flame[2], p: 0.25 * P.lives, r: 30 }); }
  // ---- what she casts.
  if (P.claw > 0) for (let s = 0; s < 2; s++) for (let k = 0; k < 3; k++) {
    // Blink Claws: an X of three-line slashes in front of her.
    const d = s ? 1 : -1;
    for (let j = 0; j < 30; j++) { const t = j / 29, x = 34 + t * 34 + k * 3, y = -96 + (s ? t : 1 - t) * 52 + k * 2 * d + Math.sin(t * Math.PI) * 4; g.px(x, y, { em: (k === 1 ? "#ffffff" : "#c8c0ff") + hex2(255 * P.claw * Math.sin(t * Math.PI)), air: true }); }
  }
  if (P.wave > 0) for (let k = 0; k < 4; k++) {
    // Soul Waves: rings of soul light rolling out of the ball.
    const r0 = 12 + (1 - P.wave) * 50 + k * 9;
    for (let j = 0; j < 30; j++) { const a = -0.9 + (j / 29) * 1.8; g.px(ballAt[0] + Math.cos(a) * r0, ballAt[1] + Math.sin(a) * r0, { em: (k % 2 ? flame[2] : flame[1]) + hex2(220 * P.wave * (1 - Math.abs(j - 14.5) / 15)), air: true }); }
  }
  if (P.ring > 0) for (let k = 0; k < 12; k++) {
    // Phantom Ring: spirit flames rising out of the ground in a ring round her.
    const a = (k / 12) * Math.PI * 2 + P.seed * 0.2, x = Math.cos(a) * 62, y = 2 + Math.sin(a) * 18;
    if (Math.sin(a) < -0.1 && P.ring < 0.95) continue;
    fl(x, y, P.ring * 1.2, k);
  }
  if (P.curse > 0) {
    // Curse: a sigil in the air where she points, a burning eye in a ring.
    const cx = 72, cy = -96, r = 14 * (0.6 + 0.4 * P.curse), A = Math.min(255, 300 * P.curse);
    for (let j = 0; j < 44; j++) { const a = (j / 44) * Math.PI * 2; g.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, { em: "#5af0ff" + hex2(A), air: true }); }
    for (let k = 0; k < 5; k++) { const a0 = -Math.PI / 2 + (k / 5) * Math.PI * 2, a1 = a0 + (Math.PI * 4) / 5; g.line(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, { em: "#a8f8ff" + hex2(A * 0.8), air: true }); }
    g.disc(cx, cy, 2.4, { em: "#ffffff" + hex2(A), air: true });
    const p = F(P.nx, P.ny); g.line(p[0] + 3, p[1], cx - r, cy, { em: "#5af0ff" + hex2(A * 0.4), air: true });
  }
  if (P.seance > 0) for (let k = 0; k < 9; k++) {
    // Seance: little cat spirits drifting up out of the ground.
    const x = -64 + k * 16 + Math.sin(k * 2 + P.seed) * 4, y = -6 - ((P.seed * 7 + k * 13) % 60) * P.seance, A = 230 * P.seance;
    g.disc(x, y, 3, { em: flame[2] + hex2(A), air: true }); g.px(x - 2, y - 3, { em: flame[1] + hex2(A), air: true }); g.px(x + 2, y - 3, { em: flame[1] + hex2(A), air: true });
    g.px(x - 1, y, { em: "#0a0e22", air: true }); g.px(x + 1, y, { em: "#0a0e22", air: true });
    for (let j = 1; j < 6; j++) g.px(x + Math.sin(j + k) * 1, y + 3 + j, { em: flame[2] + hex2(A * (1 - j / 6)), air: true });
  }

  const out = g.render(rage ? "#5af0ff" : "#c0b8ff", rage ? 0.5 : 0.4);
  if (live) return out;
  out.outline("#0c0a1c");
  finish(out, P);
  return out;
}
/** What happens to the whole picture at the end. */
function finish(out: Pix, P: Pose) {
  // The mist: she fades out downward, so the bottom of her is see-through.
  const y0 = Math.round(FGY - 6 + P.bob - 44), W = out.w;
  for (let y = Math.max(0, y0); y < out.h; y++) {
    const k = Math.min(1, (y - y0) / 40);
    for (let x = 0; x < W; x++) {
      const i = y * W + x, v = out.data[i], a = v >>> 24;
      if (!a) continue;
      const na = Math.round(a * (1 - k * 0.8));
      out.data[i] = ((na << 24) | (v & 0xffffff)) >>> 0;
    }
  }
  // Blinking out: the figure breaks up into motes.
  if (P.fade > 0) for (let i = 0; i < out.data.length; i++) {
    if (!(out.data[i] >>> 24)) continue;
    const r = rnd(i * 0.37 + Math.floor(P.seed) * 13.1);
    if (r < P.fade * 0.85) out.data[i] = r < P.fade * 0.08 ? 0xffffe8c8 : 0;
  }
}

export const MADAMENINE: Figure = { base: BASE, anims: ANIMS, paint: (p, r) => paint(p, r), fx: (p, r) => paint(p, r, true), finish, scheme: "moves", rage: { veil: 1 } };
