// The street enemies that walk on two legs, on the same skeleton as the playable Strays (gfx/hero): hips, spine,
// knees, elbows, a head that tilts, cloth that swings. Each has its own outfit, its own weapon and its own move,
// played while it winds up. Drawing only; their behaviour lives in the AI and is unchanged.
import type { Pix } from "./pixel";
import { type Hero, type Ctx, type HPose, type Pt, tones, eye, glow, hand, tri, panel, seam, band, rings, alpha, TAU, HBASE, solve } from "./hero";
import { heroPose } from "./heroes";
import { paintHero } from "./hero";
import type { CritterSprite } from "./critters";
import { Rig } from "./rig";
import { figureSprite } from "./figatlas";
import { light } from "./form";

type Head = { fur: string; snout: number; ear: "round" | "point" | "none"; eye: string; nose?: string; human?: boolean };
// A head for a street animal (or a person): skull, snout, nose, eye, ears. Hats and masks are drawn by the caller.
function beast(c: Ctx, o: Head) {
  const { g, p, M, H, hp, B } = c;
  if (o.ear !== "none") {
    g.begin(4.5);
    if (o.ear === "round") { const e = hp(3, -6.4); g.blob(e[0], e[1], 2.8, 2.8, M.fur); }
    else tri(c, hp(2, -5), hp(6.5, -4.4), hp(5 + p.ear, -11.5), M.fur);
  }
  g.begin(5);
  g.blob(H[0], H[1], B.hrx, B.hry, o.human ? M.skin : M.fur, p.tilt);
  if (o.snout > 0) { g.begin(5.25); const s0 = hp(3, 1.5), s1 = hp(3 + o.snout, 2.4); g.limb(s0[0], s0[1], s1[0], s1[1], 3.4, 2.2, M.muzzle ?? M.fur); const n = hp(4 + o.snout, 1.6); g.px(n[0], n[1], { em: o.nose ?? "#1a1020" }); g.px(n[0], n[1] + 1, { em: o.nose ?? "#1a1020" }); }
  if (p.mo > 0.4) { const m = hp(2.5 + o.snout * 0.7, 4); for (let k = 0; k < 4; k++) g.px(m[0] + k, m[1], { em: k % 2 ? "#ffffff" : "#5a0a1c" }); }
  eye(c, hp(o.human ? 3.4 : 1.6, -1.8), o.human ? 2 : 3, o.human ? 2 : 3, p.eye === 1 ? "#ff4a3a" : o.eye, { white: o.human ? "#fbf6ea" : "#f4f0d8" });
  if (o.ear !== "none") {
    g.begin(5.9);
    if (o.ear === "round") { const e = hp(-3.6, -6.6); g.blob(e[0], e[1], 3, 3, M.fur); g.blob(e[0] + 0.4, e[1] + 0.4, 1.5, 1.5, M.inner ?? M.fur); }
    else tri(c, hp(-5.5, -5), hp(-1.5, -6), hp(-5.8 - p.ear, -12.5), M.fur);
  }
}
const line = (c: Ctx, a: Pt, b: Pt, col: string, k = 1) => { const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let i = 0; i <= n; i++) c.g.px(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, { air: true, make: true, em: alpha(col, k) }); };
const S = (o: HPose) => o;

export const THUGS: Record<string, Hero & { size?: number }> = {
  // Gutter Slinger: a rat in a stained green hoodie, a bottle in each paw; an overhand lob at your feet.
  slinger: {
    build: { leg: 10, torso: 9.6, hip: 4.6, chest: 5.2, arm: 10.4, armR: 2, legR: 2, hrx: 7.4, hry: 6.6, neck: 5, shW: 4.6, hipW: 2 },
    aura: ["#ffffff", "#8cf05a", "#3a8a3a"],
    mats: (g) => ({ fur: g.mat(tones("#6a6280")), muzzle: g.mat(tones("#8a82a2")), inner: g.mat(tones("#e08aa0")), hand: g.mat(tones("#e08aa0")), top: g.mat(tones("#4a6a3a", "#0e1a14")), arm: g.mat(tones("#4a6a3a", "#0e1a14")), leg: g.mat(tones("#3a3a4a")), shoe: g.mat(tones("#5a4434"), 1), glass: g.mat(tones("#3a9a5a", "#06200e", "#e0ffe0", 0.7, 0.7), 6) }),
    stance: S({ ax: 3, ay: 8, bx: 0, by: 9 }),
    torso: (c) => { panel(c, c.M.top, false, -3, 4); seam(c, 0.6, 0, 1, 8, -0.15); band(c, 1.2, c.M.leg, 1.3); },
    head: (c) => { beast(c, { fur: "", snout: 3, ear: "round", eye: "#ff5a5a", nose: "#f08aa0" }); const { g, hp } = c; g.begin(6); const h = hp(-1, -4.5); g.blob(h[0], h[1], 7.4, 3.6, c.M.top, c.p.tilt); },
    nearHand: (c) => { const { g, HA, p } = c; if (!(p.e > 0 && p.e < 1)) { g.begin(6.2); g.limb(HA[0], HA[1] - 1, HA[0] + 1.2, HA[1] - 7, 1.6, 1.1, c.M.glass); } hand(c, 0, 1.9); return true; },
    front: (c) => { const { g, p, HA } = c; if (p.e > 0 && p.e < 1) { const x = HA[0] + p.e * 16, y = HA[1] - 6 - Math.sin(p.e * Math.PI) * 10; g.begin(7); g.limb(x - 1, y + 1.5, x + 1, y - 2.5, 1.5, 1, c.M.glass); g.px(x + 1, y - 3, { make: true, em: "#ffffff" }); } },
    attack: { n: 6, at: (i) => ([{ ax: -3, ay: -6, ab: -1, lean: -0.15, eye: 1 }, { ax: -5, ay: -9, ab: -1, lean: -0.2, eye: 1, mo: 1 }, { ax: 7, ay: -6, lean: 0.15, e: 0.15, mo: 1, eye: 1 }, { ax: 9, ay: -1, lean: 0.2, e: 0.45 }, { ax: 7, ay: 3, e: 0.8 }, { ax: 3, ay: 8 }] as HPose[])[i] },
  },
  // Skate Punk: a dog with a green mohawk and a studded vest, riding a board; marks a lane, kicks off and shreds it.
  skater: {
    build: { leg: 10.4, torso: 9.6, hip: 4.6, chest: 5.4, arm: 10.4, armR: 2, legR: 2.1, hrx: 7.6, hry: 6.8, neck: 5, shW: 4.8, hipW: 2.2 },
    aura: ["#ffffff", "#8cf05a", "#e83a8a"],
    mats: (g) => ({ fur: g.mat(tones("#c8945a")), muzzle: g.mat(tones("#e8c094")), hand: g.mat(tones("#c8945a")), top: g.mat(tones("#2a2632")), arm: g.mat(tones("#c8945a")), fore: g.mat(tones("#c8945a")), leg: g.mat(tones("#3a5aa0")), shoe: g.mat(tones("#e8e4dc"), 1), hawk: g.mat(tones("#8cf05a", "#0e2a14", "#e0ffa0")), board: g.mat(tones("#e83a8a", "#3a0a2a"), 2), wheel: g.mat(tones("#f4f0e0")), stud: g.mat(tones("#c8d0e0", "#202438", "#ffffff"), 4) }),
    stance: S({ fx: -4, gx: 5, py: 1.6, lean: 0.12, ax: 6, ay: 4, bx: -5, by: 5 }),
    carry: () => S({ fx: -4, gx: 5, py: 1.6, lean: 0.2, ax: 6, ay: 3, bx: -6, by: 4, cloth: 1 }),
    torso: (c) => { panel(c, c.M.top, true, -5, 5); for (const b of [3, 6, 9]) { const q = c.tp(4, b); c.g.px(q[0], q[1], { mat: c.M.stud }); } },
    head: (c) => { beast(c, { fur: "", snout: 4, ear: "point", eye: "#3a2810" }); const { g, hp } = c; g.begin(6); for (let k = 0; k < 5; k++) tri(c, hp(-4 + k * 2, -6.2), hp(-2 + k * 2, -6.4), hp(-3.5 + k * 2 - c.p.cloth, -11 - (k % 2) * 2), c.M.hawk, 0.6); },
    front: (c) => { const { g, p } = c; g.begin(6.4); g.limb(-9, -1.8, 10, -1.8, 1.1, 1.1, c.M.board, 0.5); g.blob(-6, 0, 1.3, 1.3, c.M.wheel); g.blob(7, 0, 1.3, 1.3, c.M.wheel); if (p.e > 0) for (let k = 0; k < 4; k++) line(c, [-12 - k * 2, -6 - k * 4], [-20 - k * 3, -6 - k * 4], "#ffffff", 0.6 - k * 0.1); },
    attack: { n: 6, at: (i) => ([{ py: 3, lean: 0.25, eye: 1, fx: -4, gx: 5, ax: 7, ay: 2 }, { py: 3.4, lean: 0.3, eye: 1, fx: -4, gx: 5, ax: 7, ay: 1, mo: 1 }, { py: 2, lean: 0.4, e: 1, fx: -4, gx: 5, ax: 4, ay: 6, bx: -9, by: 1, cloth: 2 }, { py: 2, lean: 0.4, e: 1, fx: -4, gx: 5, ax: 4, ay: 6, bx: -9, by: 1, cloth: 2 }, { py: 1.6, lean: 0.25, e: 0.5, fx: -4, gx: 5 }, { py: 1.6, lean: 0.12, fx: -4, gx: 5 }] as HPose[])[i] },
  },
  // Graffiti Tagger: a rat with a bandana over its snout and a spray can; it shakes the can and sprays pink paint.
  tagger: {
    build: { leg: 10, torso: 9.6, hip: 4.6, chest: 5.2, arm: 10.4, armR: 2, legR: 2, hrx: 7.4, hry: 6.6, neck: 5, shW: 4.6, hipW: 2 },
    aura: ["#ffffff", "#ff6ab0", "#a83ac8"],
    mats: (g) => ({ fur: g.mat(tones("#7a7090")), muzzle: g.mat(tones("#9a90ae")), inner: g.mat(tones("#e08aa0")), hand: g.mat(tones("#e08aa0")), top: g.mat(tones("#e8a03a", "#3a1a0a")), arm: g.mat(tones("#e8a03a", "#3a1a0a")), leg: g.mat(tones("#2a3050")), shoe: g.mat(tones("#e83a4a"), 1), rag: g.mat(tones("#a83ac8")), can: g.mat(tones("#c8d0e0", "#202438", "#ffffff"), 4) }),
    stance: S({ ax: 4, ay: 6, bx: 0, by: 9 }),
    torso: (c) => { panel(c, c.M.top, false, -3, 4); for (const [a, b] of [[-2, 4], [1, 7], [3, 3]]) { const q = c.tp(a, b); c.g.px(q[0], q[1], { em: "#ff6ab0", own: true }); } },
    head: (c) => { beast(c, { fur: "", snout: 3, ear: "round", eye: "#ffd23a" }); const { g, hp } = c; g.begin(5.8); const a = hp(0, 1.2), b = hp(7, 2.4); g.limb(a[0], a[1], b[0], b[1], 2.6, 2.2, c.M.rag, 0.7); },
    nearHand: (c) => { const { g, HA, p } = c; g.begin(6.2); g.limb(HA[0], HA[1] - 1, HA[0] + 0.6, HA[1] - 6, 1.6, 1.6, c.M.can); g.px(HA[0] + 0.6, HA[1] - 7, { make: true, em: "#ff6ab0" }); hand(c, 0, 1.9); if (p.e > 0) for (let k = 0; k < 14; k++) { const d = 3 + k * 1.3, s = (k % 3 - 1) * k * 0.25; g.px(HA[0] + 2 + d, HA[1] - 7 + s, { air: true, em: alpha(k % 2 ? "#ff6ab0" : "#ffb0d8", 1 - k * 0.05) }); } return true; },
    attack: { n: 6, at: (i) => ([{ ax: 3, ay: 2, wb: 1, eye: 1 }, { ax: 3, ay: -2, eye: 1 }, { ax: 3, ay: 2, eye: 1 }, { ax: 9, ay: -1, e: 1, lean: 0.1 }, { ax: 9, ay: 0, e: 1, lean: 0.12 }, { ax: 5, ay: 5 }] as HPose[])[i] },
  },
  // Hype Man: a raccoon in a gold chain with a boombox on its shoulder; it drops the beat and the rings boost the gang.
  hypeman: {
    build: { leg: 10.6, torso: 10, hip: 5.2, chest: 5.8, arm: 10.6, armR: 2.1, legR: 2.1, hrx: 7.8, hry: 7, neck: 5, shW: 5, hipW: 2.2 },
    aura: ["#ffffff", "#ffd23a", "#e83a8a"],
    mats: (g) => ({ fur: g.mat(tones("#7a7484")), muzzle: g.mat(tones("#ece6ee")), inner: g.mat(tones("#3a3440")), hand: g.mat(tones("#3a3440")), top: g.mat(tones("#e83a8a", "#2a0a2a")), arm: g.mat(tones("#e83a8a", "#2a0a2a")), leg: g.mat(tones("#2a2a3a")), shoe: g.mat(tones("#f4f0e8"), 1), gold: g.mat(tones("#f0bc3c", "#4a1e0a"), 4), box: g.mat(tones("#3a3a4a", "#08080f", "#a8a8d0"), 3), mask: g.mat(tones("#1e1a26")) }),
    stance: S({ ax: -1, ay: -6, ab: -1, bx: 0, by: 9 }),
    torso: (c) => { panel(c, c.M.top, false, -4, 5); for (let k = 0; k < 7; k++) { const q = c.tp(-2 + k, 8.6 - Math.sin((k / 6) * Math.PI) * 2.4); c.g.px(q[0], q[1], { mat: c.M.gold }); } },
    head: (c) => { beast(c, { fur: "", snout: 2.6, ear: "point", eye: "#ffd23a" }); const { g, hp } = c; g.begin(5.6); const a = hp(-2.6, -2), b = hp(5, -2); g.limb(a[0], a[1], b[0], b[1], 1.4, 1.3, c.M.mask, 0.6); },
    nearHand: (c) => { const { g, HA, p } = c; g.begin(6.2); g.slab([[HA[0] - 6, HA[1] - 9], [HA[0] + 5, HA[1] - 9], [HA[0] + 5, HA[1] - 2], [HA[0] - 6, HA[1] - 2]], c.M.box, 1); for (const dx of [-3, 2]) { g.disc(HA[0] + dx, HA[1] - 5.5, 1.8, { tone: -0.45 }); g.px(HA[0] + dx, HA[1] - 5.5, { em: p.e > 0 ? "#ffd23a" : "#5a5a6a" }); } hand(c, 0, 2); if (p.e > 0) rings(c, HA[0], HA[1] - 6, -Math.PI / 2, p.e, ["#ffffff", "#ffd23a", "#e83a8a"], 3, Math.PI, 18); return true; },
    attack: { n: 6, at: (i) => ([{ ax: -1, ay: -7, ab: -1, py: 1.4, eye: 1 }, { ax: -1, ay: -6, ab: -1, py: 0, mo: 1, eye: 1, e: 0.2 }, { ax: -1, ay: -7, ab: -1, py: 1.4, mo: 1, e: 0.5 }, { ax: -1, ay: -6, ab: -1, mo: 1, e: 0.8, bx: 6, by: -4 }, { ax: -1, ay: -7, ab: -1, e: 1.05 }, { ax: -1, ay: -6, ab: -1 }] as HPose[])[i] },
  },
  // Bin Bruiser: a huge raccoon with a trash-can lid for a shield; it raises the lid and slams the street.
  bruiser: {
    build: { leg: 11, torso: 11.4, hip: 6, chest: 7.6, arm: 12, armR: 3, legR: 2.8, hrx: 8.4, hry: 7.4, neck: 4.2, shW: 6.4, hipW: 2.7, stoop: 0.08 },
    aura: ["#ffffff", "#ff8a3a", "#c83a1a"],
    mats: (g) => ({ fur: g.mat(tones("#6a6474")), muzzle: g.mat(tones("#e8e2ea")), inner: g.mat(tones("#2a2430")), hand: g.mat(tones("#2a2430")), top: g.mat(tones("#6a6474")), arm: g.mat(tones("#6a6474")), leg: g.mat(tones("#3a3a52")), shoe: g.mat(tones("#2a2226"), 1), tank: g.mat(tones("#e8e4dc", "#3a3448")), lid: g.mat(tones("#9aa0ac", "#14161e", "#ffffff", 0.8, 0.6), 4), mask: g.mat(tones("#1e1a26")) }),
    stance: S({ ax: 6, ay: 6, bx: 6, by: -2, bb: -1 }),
    torso: (c) => { panel(c, c.M.tank, true, -4.4, 5, 0, 0, 0, 8.6); },
    head: (c) => { beast(c, { fur: "", snout: 3, ear: "point", eye: "#ff5a3a" }); const { g, hp } = c; g.begin(5.6); const a = hp(-3, -2), b = hp(5.5, -2); g.limb(a[0], a[1], b[0], b[1], 1.5, 1.3, c.M.mask, 0.6); },
    farHand: (c) => { const { g, HB } = c; g.begin(6.8); g.blob(HB[0] + 2, HB[1], 3.2, 9, c.M.lid, 0.12); for (let k = -6; k <= 6; k += 3) g.px(HB[0] + 2, HB[1] + k, { tone: -0.3 }); g.blob(HB[0] + 3.4, HB[1], 1, 2.2, c.M.lid); return true; },
    front: (c) => { const { g, p } = c; if (p.e > 0) for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; g.px(8 + Math.cos(a) * (6 + p.e * 8), -1 + Math.sin(a) * (2 + p.e * 2), { air: true, em: alpha("#d8c8a8", 1 - p.e * 0.6) }); } },
    attack: { n: 6, at: (i) => ([{ bx: 3, by: -12, bb: -1, ax: 2, ay: -10, ab: -1, lean: -0.2, eye: 1, mo: 1 }, { bx: 2, by: -14, bb: -1, ax: 1, ay: -12, ab: -1, lean: -0.25, eye: 1, mo: 1, py: -1 }, { bx: 11, by: 6, ax: 10, ay: 6, lean: 0.4, py: 3, e: 0.3, eye: 1, mo: 1 }, { bx: 11, by: 7, ax: 10, ay: 7, lean: 0.4, py: 3, e: 0.7 }, { bx: 8, by: 2, ax: 7, ay: 5, lean: 0.2, py: 1.5, e: 1 }, { ax: 6, ay: 6, bx: 6, by: -2, bb: -1 }] as HPose[])[i] },
  },
  // Dog Catcher: a person in grey overalls and a cap, a net on a pole; it swings the pole and casts the net.
  catcher: {
    build: { leg: 11, torso: 10, hip: 4.8, chest: 5.4, arm: 11, armR: 2, legR: 2.1, hrx: 6.4, hry: 6.6, neck: 5.6, shW: 4.6, hipW: 2 },
    aura: ["#ffffff", "#5af0ff", "#3a8aff"],
    mats: (g) => ({ skin: g.mat(tones("#e0b48e", "#4a1e2a")), fur: g.mat(tones("#e0b48e", "#4a1e2a")), hand: g.mat(tones("#3a3a46")), top: g.mat(tones("#7a8494", "#141a2a")), arm: g.mat(tones("#7a8494", "#141a2a")), leg: g.mat(tones("#6a7484", "#141a2a")), shoe: g.mat(tones("#2a2226"), 1), cap: g.mat(tones("#3a5aa0")), pole: g.mat(tones("#c8d0e0", "#202438", "#ffffff"), 3), net: g.mat(tones("#e8e4dc")) }),
    stance: S({ ax: 5, ay: 6, wa: -1.2 }),
    torso: (c) => { seam(c, 1, 0, 1, 9, -0.16); const q = c.tp(2.4, 7); c.g.rect(q[0], q[1], 2, 2, { em: "#ffd23a", own: true }); },
    head: (c) => { beast(c, { fur: "", snout: 0, ear: "none", eye: "#3a2810", human: true }); const { g, hp } = c; g.begin(6); const a = hp(0, -4.6); g.blob(a[0], a[1], 6.6, 3.4, c.M.cap, c.p.tilt); const b = hp(5, -3.4), d = hp(10, -2.8); g.limb(b[0], b[1], d[0], d[1], 1.1, 0.9, c.M.cap); },
    nearHand: (c) => { const { g, HA, p } = c, d: Pt = [Math.cos(p.wa), Math.sin(p.wa)]; g.begin(6.1); g.limb(HA[0] - d[0] * 3, HA[1] - d[1] * 3, HA[0] + d[0] * 16, HA[1] + d[1] * 16, 0.8, 0.8, c.M.pole); if (!(p.e > 0)) { const n: Pt = [HA[0] + d[0] * 18, HA[1] + d[1] * 18]; for (let a = 0; a < TAU; a += 0.5) g.px(n[0] + Math.cos(a) * 3, n[1] + Math.sin(a) * 3, { make: true, mat: c.M.net }); } hand(c, 0, 1.9); return true; },
    front: (c) => { const { g, p, HA } = c; if (p.e > 0 && p.e < 1.2) { const cx = HA[0] + 6 + p.e * 14, cy = HA[1] - 10 + p.e * 4, r = 3 + p.e * 4; for (let k = -r; k <= r; k += 2) { line(c, [cx + k, cy - r], [cx + k, cy + r], "#e8e4dc", 0.9); line(c, [cx - r, cy + k], [cx + r, cy + k], "#e8e4dc", 0.9); } g.lights.push({ x: cx, y: cy, z: 9, c: "#5af0ff", p: 0.2, r: 14 }); } },
    attack: { n: 6, at: (i) => ([{ ax: -2, ay: -7, ab: -1, wa: -2.4, lean: -0.15, eye: 1 }, { ax: -3, ay: -9, ab: -1, wa: -2.8, lean: -0.2, eye: 1 }, { ax: 8, ay: -5, wa: -0.6, lean: 0.2, e: 0.2 }, { ax: 9, ay: -2, wa: -0.2, lean: 0.25, e: 0.6 }, { ax: 7, ay: 2, wa: 0.3, e: 1 }, { ax: 5, ay: 6, wa: -1.2 }] as HPose[])[i] },
  },
  // Rat Shaman: a hunched rat in a ragged cloak with a skull staff; green fire in the skull calls the rats.
  shaman: {
    build: { leg: 9.4, torso: 9.4, hip: 4.8, chest: 5.4, arm: 10.6, armR: 2, legR: 1.9, hrx: 7.4, hry: 6.8, neck: 4.6, shW: 4.6, hipW: 2, stoop: 0.2 },
    aura: ["#e0ffc0", "#8cf05a", "#3a8a3a"],
    mats: (g) => ({ fur: g.mat(tones("#7a7090")), muzzle: g.mat(tones("#9a90ae")), inner: g.mat(tones("#e08aa0")), hand: g.mat(tones("#e08aa0")), top: g.mat(tones("#4a3a5a", "#0e0a1a")), arm: g.mat(tones("#4a3a5a", "#0e0a1a")), leg: g.mat(tones("#4a3a5a", "#0e0a1a")), shoe: g.mat(tones("#3a2e2c")), staff: g.mat(tones("#7a5a3a")), bone: g.mat(tones("#ece8cc", "#4a4460")) }),
    stance: S({ ax: 5, ay: 2, wa: -1.5 }),
    back: (c) => { const { g, P, p } = c; g.bias = -0.14; tri(c, c.tp(-4, 9), [P[0] - 6 - p.cloth * 2, -2], [P[0] + 2, -2], c.M.top, 1); g.bias = 0; },
    torso: (c) => { seam(c, -1, 0, 1, 9, -0.2); for (const [a, b] of [[2, 5], [-2, 7]]) { const q = c.tp(a, b); c.g.px(q[0], q[1], { mat: c.M.bone }); } },
    head: (c) => { beast(c, { fur: "", snout: 3.4, ear: "round", eye: "#8cf05a" }); const { g, hp } = c; g.begin(6.2); const h = hp(-1, -3.8); g.blob(h[0], h[1], 8, 4.6, c.M.top, c.p.tilt); },
    nearHand: (c) => { const { g, HA, p } = c, d: Pt = [Math.cos(p.wa), Math.sin(p.wa)]; g.begin(6.1); g.limb(HA[0] - d[0] * 8, HA[1] - d[1] * 8, HA[0] + d[0] * 10, HA[1] + d[1] * 10, 0.9, 0.9, c.M.staff); const s: Pt = [HA[0] + d[0] * 12, HA[1] + d[1] * 12]; g.blob(s[0], s[1], 2.6, 2.4, c.M.bone); g.px(s[0] - 1, s[1], { em: "#8cf05a" }); g.px(s[0] + 1, s[1], { em: "#8cf05a" }); glow(c, s[0], s[1], 3 + Math.round(p.e * 3), "#8cf05a", 0.4 + p.e * 0.6); hand(c, 0, 1.9); return true; },
    front: (c) => { const { g, p } = c; if (p.e > 0) for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + p.e * 3; g.px(Math.cos(a) * (6 + p.e * 6), -1 + Math.sin(a) * (2 + p.e * 1.5), { air: true, em: alpha("#8cf05a", 1 - p.e * 0.5) }); } },
    attack: { n: 6, at: (i) => ([{ ax: 3, ay: -4, wa: -1.6, eye: 1, mo: 1 }, { ax: 2, ay: -10, ab: -1, wa: -1.65, eye: 1, mo: 1, e: 0.3, lean: -0.2 }, { ax: 2, ay: -11, ab: -1, wa: -1.6, eye: 1, mo: 1, e: 0.7, lean: -0.25 }, { ax: 6, ay: 4, wa: -1.2, e: 1, lean: 0.2, py: 1 }, { ax: 5, ay: 3, wa: -1.4, e: 0.6 }, { ax: 5, ay: 2, wa: -1.5 }] as HPose[])[i] },
  },
  // Rooftop Sniper: a hooded crow with goggles and a long rifle; a red line first, then the crack.
  sniper: {
    build: { leg: 10.6, torso: 9.6, hip: 4.4, chest: 5, arm: 10.8, armR: 1.9, legR: 1.9, hrx: 7, hry: 6.6, neck: 5, shW: 4.4, hipW: 1.9 },
    aura: ["#ffffff", "#ff3a3a", "#8a0a1a"],
    mats: (g) => ({ fur: g.mat(tones("#2a2836", "#05040c", "#a89cff", 0.7, 0.55), 3), muzzle: g.mat(tones("#3a3630", "#000000", "#a8a090", 0.6, 0.6), 3), hand: g.mat(tones("#2a2836")), top: g.mat(tones("#3a4a3a", "#0a120a")), arm: g.mat(tones("#3a4a3a", "#0a120a")), leg: g.mat(tones("#2e3a2e")), shoe: g.mat(tones("#1e1a1a"), 1), rifle: g.mat(tones("#3a3a46", "#08080f", "#a0a8c8"), 4), goggle: g.mat(tones("#c89a4a", "#3a1a0a"), 3) }),
    stance: S({ ax: 6, ay: 4, wa: -0.9, bx: 4, by: 1 }),
    torso: (c) => { band(c, 3, c.M.leg, 1.1, -0.6); seam(c, 1, 0, 1, 9, -0.16); },
    head: (c) => { beast(c, { fur: "", snout: 4, ear: "none", eye: "#ff3a3a", nose: "#3a3630" }); const { g, hp } = c; g.begin(6); const a = hp(-3, -2.4), b = hp(3, -2.4); g.limb(a[0], a[1], b[0], b[1], 1.6, 1.6, c.M.goggle, 0.6); g.px(b[0], b[1], { em: "#ff5a3a" }); g.begin(6.2); const h = hp(-1.5, -4); g.blob(h[0], h[1], 7.4, 4.2, c.M.top, c.p.tilt); },
    nearHand: (c) => { const { g, HA, p } = c, d: Pt = [Math.cos(p.wa), Math.sin(p.wa)]; g.begin(6.1); g.limb(HA[0] - d[0] * 5, HA[1] - d[1] * 5, HA[0] + d[0] * 16, HA[1] + d[1] * 16, 1.2, 0.8, c.M.rifle); g.limb(HA[0] + d[0] * 2, HA[1] + d[1] * 2 - 2, HA[0] + d[0] * 6, HA[1] + d[1] * 6 - 2, 0.9, 0.9, c.M.rifle); hand(c, 0, 1.9); if (p.e > 0) { const m: Pt = [HA[0] + d[0] * 17, HA[1] + d[1] * 17]; line(c, m, [m[0] + d[0] * 40, m[1] + d[1] * 40], "#ff2a2a", p.fl > 0 ? 1 : 0.6); } if (p.fl > 0) glow(c, HA[0] + d[0] * 18, HA[1] + d[1] * 18, 4, "#ffd25c", 0.9); return true; },
    attack: { n: 6, at: (i) => ([{ ax: 9, ay: 0, wa: -0.05, bx: 7, by: 1, eye: 1, lean: 0.05 }, { ax: 9, ay: 0, wa: -0.05, bx: 7, by: 1, eye: 1, e: 1 }, { ax: 9, ay: 0, wa: -0.05, bx: 7, by: 1, eye: 1, e: 1 }, { ax: 7, ay: -1, wa: -0.3, bx: 6, by: 0, e: 1, fl: 1, lean: -0.15 }, { ax: 7, ay: 1, wa: -0.4, lean: -0.1 }, { ax: 6, ay: 4, wa: -0.9 }] as HPose[])[i] },
  },
  // Taser Officer: a person in riot gear, helmet and visor, a shield on one arm and a taser in the other.
  officer: {
    build: { leg: 11.2, torso: 10.4, hip: 5.2, chest: 6, arm: 11, armR: 2.2, legR: 2.3, hrx: 6.6, hry: 6.8, neck: 5.4, shW: 5, hipW: 2.2 },
    aura: ["#ffffff", "#5af0ff", "#3a8aff"],
    mats: (g) => ({ skin: g.mat(tones("#d8a884", "#4a1e2a")), fur: g.mat(tones("#d8a884", "#4a1e2a")), hand: g.mat(tones("#1e2030")), top: g.mat(tones("#26304a", "#08081a", "#8aa0e0", 0.8, 0.45)), arm: g.mat(tones("#26304a", "#08081a")), leg: g.mat(tones("#1e2236")), shoe: g.mat(tones("#14141c"), 2), helm: g.mat(tones("#2a3248", "#05050c", "#a8b8e8", 0.8, 0.6), 4), visor: g.mat(tones("#5a8ab8", "#0a1a2a", "#e0f4ff", 0.7, 0.7), 6), shield: g.mat(tones("#9ab8d8", "#1a2a4a", "#ffffff", 0.7, 0.7), 5), taser: g.mat(tones("#f0c83a", "#3a2a0a"), 3) }),
    stance: S({ ax: 6, ay: 4, bx: 5, by: 0 }),
    torso: (c) => { for (const b of [3, 6]) seam(c, -4, 0.02, b, b, 0.12); const q = c.tp(2.6, 8); c.g.rect(q[0], q[1], 2, 2, { em: "#ffd23a", own: true }); band(c, 1.6, c.M.leg, 1.2); },
    head: (c) => { beast(c, { fur: "", snout: 0, ear: "none", eye: "#3a2810", human: true }); const { g, hp } = c; g.begin(6); const h = hp(-0.5, -2); g.blob(h[0], h[1], 7.6, 7, c.M.helm, c.p.tilt); g.begin(6.2); tri(c, hp(1, -3), hp(8.4, -2), hp(6, 3.4), c.M.visor, 1); },
    farHand: (c) => { const { g, HB } = c; g.begin(6.8); g.slab([[HB[0] + 1, HB[1] - 11], [HB[0] + 5, HB[1] - 10], [HB[0] + 5, HB[1] + 9], [HB[0] + 1, HB[1] + 10]], c.M.shield, 1.4); const q: Pt = [HB[0] + 3, HB[1] - 3]; g.rect(q[0] - 1, q[1], 3, 1, { tone: -0.3 }); return true; },
    nearHand: (c) => { const { g, HA, p } = c; g.begin(6.2); g.slab([[HA[0] - 1, HA[1] - 2.5], [HA[0] + 4, HA[1] - 2.5], [HA[0] + 4, HA[1] - 0.5], [HA[0] - 1, HA[1] - 0.5]], c.M.taser, 0.6); hand(c, 0, 1.9); if (p.e > 0) { const x0 = HA[0] + 5, y0 = HA[1] - 1.5; let x = x0, y = y0; for (let k = 0; k < 8; k++) { const nx = x + 2.6, ny = y + ((k * 7) % 5) - 2; line(c, [x, y], [nx, ny], k % 2 ? "#5af0ff" : "#ffffff"); x = nx; y = ny; } glow(c, x0 + 4, y0, 4, "#5af0ff", 0.8); } return true; },
    attack: { n: 6, at: (i) => ([{ ax: 4, ay: 1, bx: 6, by: -1, eye: 1, lean: 0.1 }, { ax: 8, ay: -1, bx: 6, by: -1, eye: 1, lean: 0.15 }, { ax: 10, ay: -1, bx: 6, by: 0, e: 1, lean: 0.12 }, { ax: 10, ay: -1, bx: 6, by: 0, e: 1, lean: 0.1 }, { ax: 8, ay: 2, bx: 5, by: 0 }, { ax: 6, ay: 4, bx: 5, by: 0 }] as HPose[])[i] },
  },
};

// What a move throws, painted over the figures from Blender (the bottle, the board, the gear are part of the models).
const FX: Partial<Record<string, (c: Ctx) => void>> = {
  skater: (c) => { if (c.p.e > 0) for (let k = 0; k < 4; k++) line(c, [-14 - k * 2, -6 - k * 4], [-24 - k * 3, -6 - k * 4], "#ffffff", 0.7 - k * 0.1); },
  tagger: (c) => { const { g, HA, p } = c; if (p.e > 0) for (let k = 0; k < 26; k++) { const d = 3 + k * 0.9, s = (k % 5 - 2) * k * 0.1; g.px(HA[0] + 1 + d, HA[1] - 7 + s, { air: true, em: alpha(k % 2 ? "#ff6ab0" : "#ffb0d8", 1 - k * 0.025) }); } },
  hypeman: (c) => { if (c.p.e > 0) rings(c, c.HA[0], c.HA[1] - 6, -Math.PI / 2, c.p.e, ["#ffffff", "#ffd23a", "#e83a8a"], 3, Math.PI, 18); },
  bruiser: (c) => { THUGS.bruiser.front!(c); },
  catcher: (c) => { THUGS.catcher.front!(c); },
  shaman: (c) => { const { HA, p } = c, d: Pt = [Math.cos(p.wa), Math.sin(p.wa)]; glow(c, HA[0] + d[0] * 12, HA[1] + d[1] * 12, 3 + Math.round(p.e * 3), "#8cf05a", 0.4 + p.e * 0.6); THUGS.shaman.front!(c); },
  sniper: (c) => { const { HA, p } = c, d: Pt = [Math.cos(p.wa), Math.sin(p.wa)], m: Pt = [HA[0] + d[0] * 19, HA[1] + d[1] * 19]; if (p.e > 0) line(c, m, [m[0] + d[0] * 40, m[1] + d[1] * 40], "#ff2a2a", p.fl > 0 ? 1 : 0.7); if (p.fl > 0) glow(c, m[0], m[1], 5, "#ffd25c", 1); },
  officer: (c) => { const { HA, p } = c; if (p.e <= 0) return; const x0 = HA[0] + 7, y0 = HA[1] - 2; let x = x0, y = y0; for (let k = 0; k < 8; k++) { const nx = x + 2.6, ny = y0 + ((k * 7) % 5) - 2; line(c, [x, y], [nx, ny], k % 2 ? "#5af0ff" : "#ffffff"); x = nx; y = ny; } glow(c, x0 + 4, y0, 4, "#5af0ff", 0.8); },
};

const cache = new Map<string, CritterSprite>();
export function thug(kind: string, elite = false): CritterSprite | null {
  const h = THUGS[kind];
  if (!h) return null;
  const key = kind + (elite ? ":e" : "");
  const hit = cache.get(key);
  if (hit) return hit;
  const fx = FX[kind], fig = figureSprite(kind, 8, elite, fx ? 18 : 0, fx && ((p, i, f) => {
    const g = new Rig(100, 80); g.ox = 46; g.oy = 72;
    fx(solve({ ...HBASE, ...heroPose(h, i < 0 ? "run" : "attack", i < 0 ? f : i) }, h.build, g, h.mats(g)));
    p.draw(light(g.render(h.rim ?? "#6a9cff", 0.42)), p.ox - 46, p.oy - 72);
  }));
  if (fig) { cache.set(key, fig); return fig; }
  const fin = (p: Pix) => { if (elite) p.rim("#ffd27a", "#3a1a40", 0.45, 0.2); return p.canvas(); };
  const frames = Array.from({ length: 8 }, (_, i) => fin(paintHero(h, heroPose(h, "run", i))));
  const atk = Array.from({ length: h.attack.n }, (_, i) => fin(paintHero(h, heroPose(h, "attack", i))));
  const fl = paintHero(h, heroPose(h, "hurt", 0));
  fl.silhouette("#fff6ea");
  const s: CritterSprite = { frames, atk, tell: atk[0], flash: fl.canvas(), w: 64, h: 62, ax: 32, ay: 57 };
  cache.set(key, s);
  return s;
}
export const THUG_KINDS = Object.keys(THUGS);
