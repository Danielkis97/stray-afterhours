// Anime Strays, part three: Mic Drop, Clown Bot, Good Boy, Brawler, Grave Shift, Graviton.
import { type Hero, type Ctx, tones, panel, seam, band, tri, glow, flame, alpha, TAU } from "./hero";
import { FROG as FROG0 } from "./hero_frog";
import { ROBOT as ROBOT0 } from "./hero_robot";
import { DOG as DOG0 } from "./hero_dog";
import { BULL as BULL0 } from "./hero_bull";
import { ZOMBIE as ZOMBIE0 } from "./hero_zombie";
import { ALIEN as ALIEN0 } from "./hero_alien";
import { lock, sway, face, skull, cap, fringe, pointEar, coatTails, coatHems, tail, cuffs } from "./anime";

// Mic Drop, the sound monk: a street MC. Spiky green hair, frog eyes on the pushed-back hood, headphones, a loud jacket.
export const FROG: Hero = {
  ...FROG0,
  build: { leg: 15, torso: 10.4, hip: 4.4, chest: 5.2, arm: 12, armR: 2, legR: 2.2, hrx: 6.9, hry: 6.7, neck: 5.4, shW: 4.6, hipW: 2.1, foot: 4 },
  mats: (g) => {
    const m = FROG0.mats(g), jacket = g.mat(tones("#2f6cf0", "#0c0c40", "#b0e0ff", 0.8, 0.5));
    return { ...m, frog: m.skin, skin: g.mat(tones("#c98a62", "#3c1838", "#ffe0b8", 0.75, 0.5)), jacket, top: g.mat(tones("#f0ece4", "#4a4468", "#ffffff", 0.7, 0.5)), arm: jacket, hand: g.mat(tones("#c98a62", "#3c1838", "#ffe0b8", 0.75, 0.5)), hair: g.mat(tones("#4ed83a", "#0c3a4a", "#f0ffa0", 0.8, 0.6)), leg: g.mat(tones("#2c2e48", "#0a0a1a", "#a0a8e0", 0.8, 0.42)), hips: g.mat(tones("#2c2e48", "#0a0a1a", "#a0a8e0", 0.8, 0.42)), shin: g.mat(tones("#2c2e48", "#0a0a1a", "#a0a8e0", 0.8, 0.42)) };
  },
  stance: { ...FROG0.stance, fx: -3.6, gx: 4.2 },
  back: (c) => coatTails(c, c.M.jacket, c.M.frog, { drop: 6, w: 3 }),
  torso: (c) => {
    const { g, M, B } = c;
    panel(c, M.jacket, false, -1.8, 3.8, 0.02, -0.02);
    for (let b = 0.6; b < B.torso; b += 0.5) { const q = c.tp(-2, b), r = c.tp(4, b); g.px(q[0], q[1], { mat: M.frog, own: true }); g.px(r[0], r[1], { mat: M.frog, own: true }); }
    for (const [a, b] of [[-1, 8.6], [-0.4, 7.4], [0.5, 6.6], [2.2, 6.8], [3, 7.8]]) { const q = c.tp(a, b); g.px(q[0], q[1], { mat: M.gold }); }
    g.begin(3.5); const md = c.tp(1.3, 5.4); g.blob(md[0], md[1], 1.9, 1.9, M.gold); g.px(md[0], md[1], { tone: -0.3 });
    // the hood lies on the shoulders and stares with two frog eyes
    g.begin(4.1); const h = c.tp(-3.4, B.torso + 0.6); g.blob(h[0], h[1], 4.4, 3.2, M.frog, 0.3);
    for (const d of [-2.4, 1.2]) { g.blob(h[0] + d, h[1] - 2, 1.5, 1.5, M.frog); g.px(h[0] + d, h[1] - 2, { em: "#fbf8ec" }); g.px(h[0] + d - 1, h[1] - 2, { em: "#14111f" }); }
  },
  sleeve: (c, side) => { const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA; g.blob(e[0] + (h[0] - e[0]) * 0.3, e[1] + (h[1] - e[1]) * 0.3, 2.5, 2.5, M.jacket); g.blob(e[0] + (h[0] - e[0]) * 0.62, e[1] + (h[1] - e[1]) * 0.62, 2.1, 2.1, M.frog); },
  head: (c) => {
    const { g, p, M } = c, w = sway(c);
    g.begin(4.6); const fc = c.hp(7, 0.8); g.blob(fc[0], fc[1], 1.5, 2.5, M.dark);
    skull(c, M.skin);
    cap(c, M.hair, 0.2);
    face(c, { skin: M.skin, iris: "#1ea84a", light: "#c8ff6a", brow: "#1e6a2a", fang: true });
    // hair stands up like a graffiti crown
    for (const [x, x1, y1, r] of [[-5.4, -11, -7.4, 2.4], [-3.4, -8, -12, 2.6], [-0.6, -3, -14.8, 2.7], [2.6, 3.4, -14, 2.6], [5, 8.6, -10.4, 2.2]]) lock(c, [[x, -5], [(x + x1) / 2 - w * 0.2, (y1 - 5) / 2 - 1], [x1 - w * 0.6, y1]], r, M.hair, 0.35, 6);
    fringe(c, M.hair, [[5.2, -5, 8, -0.8, 1.6], [2.4, -5.4, 4.6, -1.6, 1.7], [-1, -5.2, 0, -1.2, 1.7], [-4.6, -3, -5.4, 2.4, 1.6]]);
    for (let a = 0; a <= 1; a += 0.04) { const q = c.hp(-6.6 + a * 13.6, -2 - Math.sin(a * Math.PI) * 6.4); g.px(q[0], q[1], { mat: M.dark, make: true }); }
    g.begin(6.6); const nc = c.hp(-6, 0.8); g.blob(nc[0], nc[1], 2.5, 3.2, M.dark);
    for (let a = 0; a < TAU; a += 0.5) g.px(nc[0] + Math.cos(a) * 1.3, nc[1] + Math.sin(a) * 1.9, { em: (a + p.t * 0.4) % 2 < 1 ? "#a8ff6a" : "#3aa84a" });
    glow(c, nc[0], nc[1], 3, "#8cf05a", 0.35, 8);
  },
  front: (c) => FROG0.front!({ ...c, hp: (x, y) => c.hp(x - 4.4, y + 1.2) }),
  // Awakened: the wall of sound, an equaliser that dances in an arc behind him.
  wake: (c) => {
    const { g, p, C, look } = c, [c0, c1, c2] = look!.cols;
    for (let k = 0; k < 15; k++) { const a = Math.PI * (0.92 + (k / 14) * 1.16), h = 4 + Math.round(4.4 * Math.abs(Math.sin((p.t / 8) * TAU + k * 1.7)) + (k % 3)); for (let j = 0; j < h; j++) for (const s of [0, 1]) if (j % 3 !== 2) { const r = 18 + j; g.px(C[0] - 1 + Math.cos(a) * r - Math.sin(a) * s, C[1] - 6 + Math.sin(a) * r * 0.94 + Math.cos(a) * s, { air: true, em: j > h - 3 ? c0 : j > h / 2 ? c1 : c2 }); } }
  },
};

// Clown Bot, the engineer: a porcelain jester android. White mask face with a painted tear, two-horned cap with bells,
// a frock coat in orange and black, the gatling for a forearm.
export const ROBOT: Hero = {
  ...ROBOT0,
  build: { leg: 15.8, torso: 10.8, hip: 4.2, chest: 5.2, arm: 12.2, armR: 1.8, legR: 1.75, hrx: 6.7, hry: 6.7, neck: 5.4, shW: 4.8, hipW: 2.1, foot: 4 },
  mats: (g) => {
    const m = ROBOT0.mats(g), coat = g.mat(tones("#2c2c40", "#08081a", "#a0a8e0", 0.82, 0.45), 1);
    return { ...m, porc: g.mat(tones("#f4f0f2", "#544a80", "#ffffff", 0.66, 0.6), 3), coat, orange: g.mat(tones("#ff8a24", "#5a1420", "#ffe89a", 0.8, 0.6), 1), shoe: g.mat(tones("#e03a3c", "#3a0a2c", "#ffd0c0", 0.8, 0.6), 4), leg: m.dark, shin: m.steel };
  },
  stance: { ...ROBOT0.stance, fx: -3.6, gx: 4.2 },
  back: (c) => { ROBOT0.back!(c); coatTails(c, c.M.coat, c.M.orange, { drop: 12, w: 2.6 }); },
  torso: (c) => {
    const { g, p, M, N, B } = c;
    panel(c, M.orange, true, -1.2, 3.8, 0, 0, 1);
    panel(c, M.coat, false, -1.6, 4.2, 0, 0);
    for (const b of [2.4, 4]) { const q = c.tp(1.4, b); g.px(q[0], q[1], { mat: M.gold }); }
    const co = c.tp(1.4, 7), k = 0.7 + 0.3 * Math.sin(p.t * 1.1); g.disc(co[0], co[1], 1.5, { mat: M.black }); g.px(co[0], co[1], { em: "#e8ffff" }); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.px(co[0] + x, co[1] + y, { em: "#5af0ff" });
    glow(c, co[0], co[1], 3, "#5af0ff", 0.5 * k, 6);
    coatHems(c, M.coat, 6.5, 2);
    g.begin(4.1); for (let i = 0; i < 6; i++) g.blob(N[0] - 4.4 + i * 1.9, N[1] + 0.9 + (i % 2) * 0.6, 1.7, 1.9, i % 2 ? M.white : M.orange);
    void B;
  },
  sleeve: (c, side) => { const { g, M } = c, s = side ? c.SB : c.SA, e = side ? c.EB : c.EA; g.blob(s[0], s[1], 2.5, 2.4, M.orange); g.blob(e[0], e[1], 1.9, 1.9, M.steel); },
  head: (c) => {
    const { g, p, M } = c, w = sway(c);
    // the jester cap: two long horns of cloth with a bell each
    const horn = (x: number, x1: number, y1: number, x2: number, y2: number, mat: number, z: number) => { lock(c, [[x, -5.6], [x1, y1], [x2 - w * 0.8, y2]], 3, mat, 0.9, z); const q = c.hp(x2 - w * 0.8, y2 + 1); g.blob(q[0], q[1], 1.6, 1.6, M.gold); g.px(q[0], q[1] + 1, { tone: -0.3 }); };
    horn(2.4, 8.4, -10.6, 12.6, -5.4 + p.ear, M.coat, 4.4);
    skull(c, M.porc);
    const cyan = p.eye === 1 ? ["#ff3a3a", "#ffb0a0"] : ["#1ec8f0", "#d0ffff"];
    face(c, { skin: M.porc, iris: cyan[0], light: cyan[1], white: "#241c3a", brow: "#c8c0d8", glow: cyan[0] });
    // painted tear and diamond, a red nose tip, the seam of the jaw
    for (const [x, y, col] of [[-1, 3.6, "#e8343c"], [-1, 4.6, "#e8343c"], [4.4, 3.6, "#e8343c"], [4.4, -3, "#e8343c"], [-0.4, -3, "#e8343c"]] as [number, number, string][]) { const q = c.hp(x, y); g.px(q[0], q[1], { em: col }); }
    const j = c.hp(-3.6, 2); for (let k = 0; k < 4; k++) g.px(j[0] + k * 0.5, j[1] + k, { tone: -0.2 });
    g.begin(5.6); const a = c.hp(-0.6, -5); g.blob(a[0], a[1], 7.6, 3.6, M.orange, p.tilt - 0.06);
    for (let x = 0; x <= 7; x += 0.5) for (let y = -9; y <= -2; y += 0.5) { const q = c.hp(x + 0.6, y); g.px(q[0], q[1], { mat: M.coat, own: true }); }
    for (let k = -7; k <= 6; k++) { const q = c.hp(k, -2.6 - Math.abs(k) * 0.05); g.px(q[0], q[1], { mat: M.gold, own: true }); }
    horn(-3, -9, -11.4, -13.6, -4.4 - p.ear, M.orange, 6);
    if (Math.floor(p.t / 2) % 2 === 0) { const q = c.hp(-13.6 - w * 0.8, -3.4 - p.ear); glow(c, q[0], q[1], 2, "#ffd25c", 0.4, 8); }
  },
  // Awakened: two gun pods unfold over the shoulders, cores hot.
  wake: (c) => {
    const { g, p, M, look } = c, [c0, c1] = look!.cols;
    for (const [a, b, z] of [[-9.6, 17, 0.6], [-5, 21.6, 0.4]]) {
      const bob = Math.sin((p.t / 8) * TAU + a) * 0.8, q = c.tp(a, b), x = q[0], y = q[1] + bob, s = c.tp(-3, 8);
      g.begin(z - 0.2); g.limb(s[0], s[1], x, y, 0.8, 0.8, M.dark);
      g.begin(z); g.blob(x, y, 4, 2.9, M.orange); g.limb(x + 2, y - 0.8, x + 9, y - 1, 1, 1, M.steel); g.limb(x + 2, y + 1.2, x + 9, y + 1, 1, 1, M.steel);
      g.px(x - 1, y, { em: c0 }); g.px(x, y, { em: c0 }); g.px(x - 1, y - 1, { em: c1 }); g.px(x, y + 1, { em: c1 }); g.px(x + 9.6, y - 1, { em: c0, make: true }); g.px(x + 9.6, y + 1, { em: c0, make: true }); glow(c, x, y, 4, c1, 0.5, 6);
    }
  },
};

// Good Boy, the pack leader: the delinquent. Tousled blond hair, dog ears, plaster on the nose, a long school coat over
// the shoulders with a red lining, the nail bat.
export const DOG: Hero = {
  ...DOG0,
  build: { leg: 16, torso: 10.6, hip: 4.3, chest: 5.3, arm: 12.4, armR: 1.95, legR: 2.1, hrx: 7, hry: 6.7, neck: 5.4, shW: 4.6, hipW: 2.1, foot: 3.8 },
  mats: (g) => {
    const m = DOG0.mats(g), coat = g.mat(tones("#274a9c", "#080a30", "#a8ccff", 0.82, 0.45)), skin = g.mat(tones("#f0b88c", "#5a2448", "#fff0d8", 0.73, 0.5));
    return { ...m, skin, hand: skin, coat, arm: m.white, top: m.white, hair: g.mat(tones("#eec04a", "#6a2a30", "#fffbd0", 0.78, 0.6)), leg: g.mat(tones("#26305a", "#080820", "#98a8e8", 0.8, 0.42)), hips: g.mat(tones("#26305a", "#080820", "#98a8e8", 0.8, 0.42)) };
  },
  stance: { ...DOG0.stance, fx: -4, gx: 4.4 },
  back: (c) => { const { M } = c; tail(c, 6, 2.3, 2.1, 1.3, (i) => (i >= 5 ? M.cream : M.hair), 1.12, 0.42); coatTails(c, M.coat, M.red, { drop: 21, w: 3.4, from: 9 }); },
  torso: (c) => {
    const { g, p, M, B } = c;
    // white shirt hanging open over bandages, chain at the belt, the coat like a cape
    for (let b = 1.4; b <= 6; b += 0.5) for (let a = -0.6; a <= 3.4; a += 0.5) { const q = c.tp(a, b); g.px(q[0], q[1], { mat: M.skin, own: true }); }
    for (let b = 6; b <= B.torso + 1; b += 0.5) for (let a = 0.4 - (b - 6) * 0.2; a <= 2.6 + (b - 6) * 0.2; a += 0.5) { const q = c.tp(a, b); g.px(q[0], q[1], { mat: M.skin, own: true }); }
    for (const b of [2.4, 4]) { const q = c.tp(1.4, b); g.px(q[0], q[1], { tone: -0.2, own: true }); g.px(q[0] - 1, q[1], { tone: -0.1, own: true }); }
    g.begin(3.4); band(c, 1.4, M.red, 1, 0.2);
    for (let k = 0; k < 6; k++) { const q = c.tp(-3.4 + k, 0.6 - Math.sin(k * 0.6) * 1.8); g.px(q[0], q[1], { mat: M.gold, make: true }); }
    g.begin(3.9);
    const l = c.tp(-4.6, B.torso - 0.4), l1 = c.tp(-5.4, 2), r = c.tp(5.2, B.torso - 0.8), r1 = c.tp(6, 3);
    g.limb(l[0], l[1], l1[0] - Math.max(0, p.cloth), l1[1], 2.6, 2.3, M.coat); g.limb(r[0], r[1], r1[0], r1[1], 1.7, 1.4, M.coat);
    for (const k of [-1, 0, 1]) g.px(l[0] + k, l[1] - 1.8, { mat: M.gold });
  },
  sleeve: (c, side) => { const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA; for (const t of [0.35, 0.8]) g.blob(e[0] + (h[0] - e[0]) * t, e[1] + (h[1] - e[1]) * t, 1.9, 1.9, t < 0.5 ? M.white : M.red); },
  head: (c) => {
    const { g, p, M, N } = c, w = sway(c);
    g.begin(4.2); g.blob(N[0] + 0.4, N[1] + 0.6, 3.8, 1.6, M.red); for (let k = 0; k < 3; k++) g.px(N[0] - 1.6 + k * 2, N[1] + 1.4, { mat: M.steel });
    g.begin(4.3);
    for (const [x, y, dx, dy, r] of [[-3, 0, -6, 5, 2.4], [-3.6, -2, -7.6, 0.4, 2.4], [-3, -4, -7, -4.6, 2.2]] as number[][]) lock(c, [[x, y], [x + dx * 0.55 - w * 0.3, y + dy * 0.45], [x + dx - w * 0.8, y + dy]], r, M.hair);
    pointEar(c, 4, -6.4, 2.6, 5.4 + p.ear, M.ear, M.pink, 2);
    skull(c, M.skin);
    cap(c, M.hair);
    face(c, { skin: M.skin, iris: "#2a78e0", light: "#a8e8ff", brow: "#8a5420", fang: true });
    const pl = c.hp(-1.6, 4.2); g.rect(pl[0] - 2, pl[1], 3, 2, { em: "#fbf4e2" }); g.px(pl[0] - 1, pl[1], { em: "#e0c8a0" });
    fringe(c, M.hair, [[5, -5, 7.8, -0.4, 1.5], [2.6, -5.4, 5, -1.6, 1.6], [-0.4, -5.4, 0.6, -1.4, 1.6], [-3, -4.6, -3.8, 0.4, 1.6], [-5.4, -2, -6, 4, 1.7]]);
    for (const [x, x1, y1] of [[0.6, 2.6, -10.6], [-2, -2.2, -11.4]]) lock(c, [[x, -6], [x1 - w * 0.3, y1]], 1.7, M.hair, 0.3, 6);
    // near ear flops over when he is calm
    g.begin(6.3); lock(c, [[-4, -6.6], [-7, -9.6 - Math.max(0, p.ear)], [-10.4, -6 - Math.abs(p.ear) * 4]], 2.3, M.ear, 1);
  },
  // Awakened: the spirit of the pack, a great wolf's head that rises behind him.
  wake: (c) => {
    const { g, p, C, look } = c, [c0, c1, c2] = look!.cols, y0 = Math.round(C[1] - 31 + Math.sin((p.t / 8) * TAU) * 0.9), x0 = Math.round(C[0] - 24);
    const W = ["......#..........#......", ".....##.........##......", "....#o#........#o#......", "....#oo#......#oo#......", "...#ooo########ooo#.....", "...#oooooooooooooo##....", "..#ooooooooooooooooo#...", "..#oo**oooooo**ooooo##..", ".#ooo***oooo***oooooo##.", ".#oooo**oooo**oooooooo##", "#ooooooooooooooooooooo##", "#oooooooooooooooooooooo#", ".#oooooooooooo##########", ".#ooooooooooo#.*.*.*.*..", "..#oooooooooo#..........", "..#oooooooooo#*.*.*.*...", "...#ooooooooo#########..", "...##ooooooooooooooo#...", "..#.#oooooooooooo###....", "....##ooooooooo##.......", "...#..#ooooooo#..#......", ".......#..#..#.........."];
    g.stamp(x0, y0, W, { "#": { air: true, em: alpha(c1, 0.75) }, o: { air: true, em: alpha(c2, 0.3) }, "*": { air: true, em: c0 } });
  },
};

// Brawler, the berserker: a giant with a dark red mane and bull horns, bare chest, boxing robe on the shoulders.
export const BULL: Hero = {
  ...BULL0,
  build: { leg: 15.4, torso: 12.4, hip: 5, chest: 7.2, arm: 14.4, armR: 2.8, legR: 2.8, hrx: 6.6, hry: 6.5, neck: 4.4, shW: 6.6, hipW: 2.6, stoop: 0.05, foot: 4.2 },
  mats: (g) => {
    const m = BULL0.mats(g), skin = g.mat(tones("#c07a54", "#3c1030", "#ffdcb0", 0.78, 0.55));
    return { ...m, skin, top: skin, arm: skin, hide: skin, hand: skin, shin: skin, hair: g.mat(tones("#b0262c", "#2a0620", "#ffa070", 0.8, 0.55)), robe: g.mat(tones("#f0e8dc", "#4a3c68", "#ffffff", 0.72, 0.5)), trim: g.mat(tones("#d42e30", "#3a0828", "#ffb08a", 0.8, 0.5)) };
  },
  stance: { ...BULL0.stance, fx: -4.2, gx: 5 },
  back: (c) => { BULL0.back!({ ...c, M: { ...c.M, dark: c.M.hair } }); coatTails(c, c.M.robe, c.M.trim, { drop: 20, w: 3.6, from: 10 }); },
  torso: (c) => {
    const { g, M, B } = c;
    // carved muscle: pecs, a line down the middle, four rows of belly
    for (let a = -3.6; a <= 5.4; a += 0.5) { const q = c.tp(a, 7.6 - Math.abs(Math.abs(a - 1.2) - 2.2) * 0.4); g.px(q[0], q[1], { tone: -0.26, own: true }); }
    seam(c, 1.2, 0, 2.6, B.torso - 1.4, -0.2);
    for (const b of [4, 5.8]) for (const a of [-0.6, 0, 2.2, 3]) { const q = c.tp(a, b); g.px(q[0], q[1], { tone: -0.18, own: true }); }
    for (const [a, b] of [[-2, 9], [-1.4, 8.6], [-0.8, 8.2]]) { const q = c.tp(a, b); g.px(q[0], q[1], { em: "#e89a7a", own: true }); }
    g.begin(3.4); band(c, 2, M.gold, 1.9, 0.3);
    g.begin(3.7); const pl = c.tp(1.2, 2.1); g.blob(pl[0], pl[1], 3, 2.7, M.gold); g.px(pl[0], pl[1], { em: "#e8343c" }); g.px(pl[0] - 1, pl[1], { em: "#ff8a8a" }); g.px(pl[0], pl[1] - 1, { em: "#ff8a8a" });
    // the robe slides off the shoulders
    g.begin(3.9); const l = c.tp(-6.4, B.torso - 1.4), l1 = c.tp(-7.4, 3); g.limb(l[0], l[1], l1[0] - Math.max(0, c.p.cloth), l1[1], 2.4, 2.4, M.robe); for (let k = 0; k < 8; k++) { const q = c.tp(-5.4, B.torso - 1.6 - k); g.px(q[0], q[1], { mat: M.trim }); }
  },
  sleeve: (c, side) => {
    const { g, M } = c, s = side ? c.SB : c.SA, e = side ? c.EB : c.EA, h = side ? c.HB : c.HA;
    g.blob(s[0], s[1] + 0.4, 3.6, 3.4, M.skin); const x = (s[0] + e[0]) / 2, y = (s[1] + e[1]) / 2; g.px(x + 1, y, { tone: -0.16 }); g.px(x + 1, y + 1, { tone: -0.12 });
    for (const t of [0.4, 0.62]) g.blob(e[0] + (h[0] - e[0]) * t, e[1] + (h[1] - e[1]) * t, 2.6, 2.6, M.white);
  },
  head: (c) => {
    const { g, p, M } = c, w = sway(c);
    const horn = (s: number, z: number) => lock(c, [[s * 4.6, -5.4], [s * 9.6, -7.4], [s * 12, -13.6]], 2.2, M.horn, 0.4, z);
    g.begin(4.2);
    for (const [x, y, dx, dy, r] of [[-3, 0, -7, 9, 3], [-4, -2, -10, 4, 2.8], [-3.6, -4, -9.4, -1.6, 2.6], [-2, 2, -4, 11, 2.4]] as number[][]) lock(c, [[x, y], [x + dx * 0.6 - w * 0.4, y + dy * 0.45], [x + dx - w, y + dy - Math.max(0, w)]], r, M.hair);
    horn(1, 4.4);
    skull(c, M.skin);
    cap(c, M.hair);
    face(c, { skin: M.skin, iris: "#e02a1a", light: "#ffb04a", brow: "#4a0a18", fang: true, glow: p.eye === 1 ? "#ff4a2a" : undefined });
    // jaw beard, gold ring in the nose
    for (const [x, y] of [[-3.4, 4], [-2.8, 4.8], [-2, 5.5], [-1.2, 6], [-0.4, 6.3], [0.4, 6.5], [1.2, 6.5], [2, 6.5], [2.8, 6.3], [3.6, 5.9]]) { const q = c.hp(x, y); g.px(q[0], q[1], { mat: M.hair, make: true }); g.px(q[0], q[1] + 1, { mat: M.hair, make: true }); }
    const n = c.hp(2.9, 3.6); g.px(n[0], n[1], { mat: M.gold, em: "#ffd25c" }); g.px(n[0] + 1, n[1], { mat: M.gold, em: "#d8902a" });
    fringe(c, M.hair, [[4.8, -5, 7.8, -0.6, 1.6], [2.2, -5.4, 4.2, -1.6, 1.6], [-1.2, -5.2, -2.8, -1, 1.8], [-5, -2.4, -6, 5, 2]]);
    for (const [x, x1, y1] of [[1.4, 1, -11], [-1.4, -4, -11.6]]) lock(c, [[x, -6], [x1 - w * 0.4, y1]], 2, M.hair, 0.35, 6);
    if (p.e2 > 0) for (let k = 0; k < 6; k++) { const u = (p.e2 + k * 0.17) % 1; g.px(n[0] + 3 + u * 7, n[1] + 1 - u * 3 + Math.sin(k * 2) * 1.2, { air: true, em: u < 0.5 ? "#ffffffa0" : "#ffffff50" }); }
    horn(-1, 6.3);
  },
  // Awakened: horns and fists on fire.
  wakeFront: (c) => {
    const { p, look } = c, L = look!, t = p.t * (TAU / 8) * 1.2;
    for (const s of [-1, 1]) { const q = c.hp(s * 12, -12.6); c.g.begin(8); flame(c, q[0], q[1], 2.1, t + s, L.cols, -0.12, 0.5); }
    for (const h of [c.HA, c.HB]) { c.g.begin(8); flame(c, h[0] + 1, h[1] - 2.4, 1.9, t + h[0], L.cols, -0.3, 0.5); }
  },
};

// Grave Shift, the necromancer: a pale gravekeeper under a wide torn hat, black hair over one eye, long coat in tatters,
// stitches on the cheek, the soul lantern.
export const ZOMBIE: Hero = {
  ...ZOMBIE0,
  build: { leg: 16.4, torso: 10.8, hip: 4, chest: 4.8, arm: 12.6, armR: 1.7, legR: 1.85, hrx: 6.8, hry: 6.7, neck: 5.4, shW: 4.2, hipW: 1.9, stoop: 0.05, foot: 3.8 },
  mats: (g) => {
    const m = ZOMBIE0.mats(g), coat = g.mat(tones("#3a3f4e", "#0a0c1c", "#a8d8c8", 0.82, 0.42)), skin = g.mat(tones("#b8d8b0", "#24305e", "#f8ffe8", 0.72, 0.5));
    return { ...m, skin, hand: skin, fore: skin, coat, arm: coat, shirt: coat, top: m.shirt, hair: g.mat(tones("#26283c", "#06060f", "#8ab0b8", 0.8, 0.5)), hat: g.mat(tones("#33303e", "#0a0814", "#a098b8", 0.82, 0.42)), leg: g.mat(tones("#2c2a3a", "#0a0816", "#9890c0", 0.8, 0.4)), hips: g.mat(tones("#2c2a3a", "#0a0816", "#9890c0", 0.8, 0.4)), soul: g.mat(tones("#5ac84a", "#0c3a3a", "#e8ffc0", 0.78, 0.55)) };
  },
  stance: { ...ZOMBIE0.stance, hx: 0.4, hy: 0, fx: -3.4, gx: 4 },
  leg: undefined,
  back: (c) => { ZOMBIE0.back!(c); coatTails(c, c.M.coat, c.M.soul, { drop: 14.5, w: 2.7, n: 4 }); },
  torso: (c) => {
    const { g, M, B, N } = c;
    panel(c, M.coat, false, -1.4, 3.8, 0.02, -0.02);
    seam(c, 1.4, 0, 1, B.torso - 1, -0.14); for (const b of [3, 5, 7]) { const q = c.tp(1.4, b); g.px(q[0] + 1, q[1], { mat: M.bone, own: true }); }
    g.begin(3.4); band(c, 1.8, M.wood, 1, 0.8); const bk = c.tp(1.8, 1.4); g.px(bk[0], bk[1], { mat: M.bone }); g.px(bk[0] + 1, bk[1], { mat: M.bone }); g.px(bk[0], bk[1] + 1, { mat: M.bone });
    coatHems(c, M.coat, 8, 2);
    g.begin(4.1); tri(c, [N[0] - 4.8, N[1] + 3], [N[0] - 1, N[1] + 2.4], [N[0] - 5.4, N[1] - 2.4], M.coat, 0.9); tri(c, [N[0] + 2.2, N[1] + 2.8], [N[0] + 5.4, N[1] + 2.4], [N[0] + 5.6, N[1] - 1], M.coat, 0.9);
    cuffs(c, M.wood, 2.1);
  },
  sleeve: (c, side) => { const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA; g.blob(e[0] + (h[0] - e[0]) * 0.3, e[1] + (h[1] - e[1]) * 0.3 + 0.6, 2.3, 2.3, M.coat); g.px(e[0] + (h[0] - e[0]) * 0.75, e[1] + (h[1] - e[1]) * 0.75, { em: "#2a3a3a" }); },
  head: (c) => {
    const { g, p, M } = c, w = sway(c);
    g.begin(4.2);
    for (const [dx, dy, r] of [[-4.6, 14, 2.4], [-7, 10, 2.2], [-1.6, 13, 2]]) lock(c, [[-3, -1], [-3 + dx * 0.7 - w * 0.4, -1 + dy * 0.45], [-3 + dx - w, -1 + dy - Math.max(0, w) * 1.4]], r, M.hair);
    skull(c, M.skin);
    cap(c, M.hair);
    face(c, { skin: M.skin, iris: "#2ea84a", light: "#d8ff8a", brow: "#1a2a30", glow: "#8cf05a", white: "#f0ffe0" });
    // stitches from the mouth to the ear
    for (let k = 0; k < 4; k++) { const q = c.hp(-3.6 + k * 1.4, 3.6 + k * 0.4); g.px(q[0], q[1], { em: "#2a3a3a" }); if (k % 2) { g.px(q[0], q[1] - 1, { em: "#2a3a3a" }); g.px(q[0], q[1] + 1, { em: "#2a3a3a" }); } }
    fringe(c, M.hair, [[5.2, -4, 8.6, 4.6, 1.2], [3.4, -4.6, 7, -0.6, 1.4], [-1, -4.6, -2, -1.4, 1.4], [-5, -2, -4.8, 6.4, 1.7]]);
    // the hat: wide, one side bitten off, a green band, a crown that leans
    g.begin(6.2); const br = c.hp(-0.4, -5.4); g.blob(br[0], br[1], 12.4, 2, M.hat, p.tilt - 0.08, 0.8);
    for (let k = -11; k <= 10; k++) { const q = c.hp(k, -4.2 - k * 0.08); g.px(q[0], q[1], { tone: -0.18 }); }
    g.begin(6.5); lock(c, [[-0.6, -7.4], [-1.6, -12], [-5.6 - w * 0.4, -16]], 5, M.hat, 1.2);
    const b0 = c.hp(-6, -7), b1 = c.hp(4.4, -7.8); g.line(b0[0], b0[1], b1[0], b1[1], { mat: M.soul }, 2); const s = c.hp(2.6, -7.8); g.px(s[0], s[1], { mat: M.bone }); g.px(s[0] + 1, s[1], { mat: M.bone });
  },
  // Awakened: three skulls circle her, bound to the lantern.
  wake: (c) => skulls(c, false),
  wakeFront: (c) => skulls(c, true),
};

// Graviton, the gravity mage: a star child. Hair like a nebula that floats upwards, antennae, black eyes full of light, a
// silver suit under a short cape, never touching the ground.
export const ALIEN: Hero = {
  ...ALIEN0,
  build: { leg: 15, torso: 10, hip: 3.7, chest: 4.4, arm: 12, armR: 1.55, legR: 1.75, hrx: 6.9, hry: 6.8, neck: 5.5, shW: 3.9, hipW: 1.8, foot: 3 },
  mats: (g) => {
    const m = ALIEN0.mats(g);
    return { ...m, skin: g.mat(tones("#c4b8f0", "#2c2068", "#fbf4ff", 0.72, 0.55)), hair: g.mat(tones("#4ae0e8", "#3a1a9a", "#ffffff", 0.78, 0.6)), tip: g.mat(tones("#c05af8", "#2a0a7a", "#ffd8ff", 0.78, 0.6)), cape: g.mat(tones("#2e2470", "#080626", "#a898ff", 0.82, 0.5)), shin: m.suit, leg: m.dark, shoe: m.suit };
  },
  stance: { ...ALIEN0.stance, air: 2.6 },
  back: (c) => { ALIEN0.back!(c); coatTails(c, c.M.cape, c.M.tip, { drop: 18, w: 2.6, from: 8.6, n: 4 }); },
  torso: (c) => {
    const { g, p, M, N, B } = c;
    panel(c, M.dark, false, -1.8, 3.4, 0.03, -0.03); seam(c, 1, 0, 0.8, B.torso - 1, -0.14);
    const bd = c.tp(1.2, 6.4); for (const [x, y, col] of [[0, 0, "#ffffff"], [1, 0, "#5af0ff"], [-1, 0, "#5af0ff"], [0, 1, "#8a4aff"], [0, -1, "#5af0ff"], [0, 2, "#8a4aff"]] as [number, number, string][]) g.px(bd[0] + x, bd[1] + y, { em: col, own: true });
    glow(c, bd[0], bd[1], 3, "#5af0ff", 0.4 + 0.12 * Math.sin(p.t), 6);
    g.begin(4.1); g.blob(N[0] - 0.6, N[1] + 1.4, 5.2, 2.2, M.cape); const cl = c.tp(2, B.torso - 0.4); g.px(cl[0], cl[1], { em: "#ffffff" }); g.px(cl[0] + 1, cl[1], { em: "#ff9aff" });
  },
  head: (c) => {
    const { g, p, M } = c, w = sway(c), f = Math.sin(p.t * 0.7);
    // weightless hair: it streams up and back, turning violet at the ends
    g.begin(4.2);
    for (const [x, y, dx, dy, r, s] of [[-3, 1, -9, 6, 2.4, 1], [-4, -1, -11, 0, 2.6, -1], [-3.4, -3.4, -10, -6.4, 2.6, 1], [-1.4, -5, -6, -11, 2.4, -1], [1.6, -5.6, -0.6, -10.4, 2, 1]] as number[][]) { const mx = x + dx * 0.6 - w * 0.4, my = y + dy * 0.55 + f * s * 0.7; lock(c, [[x, y], [mx, my]], r, M.hair, r * 0.7); lock(c, [[mx, my], [x + dx - w, y + dy - f * s * 1.4]], r * 0.7, M.tip); }
    for (const s of [1, -1]) { lock(c, [[s * 2.4 + 0.8, -7], [s * 4.4 + 1.6 - p.ear, -11], [s * 6.4 + 2 - p.ear * 2, -13.6]], 0.8, M.skin, 0.6, s > 0 ? 4.5 : 6.2); const q = c.hp(s * 6.4 + 2 - p.ear * 2, -14); g.blob(q[0], q[1], 1.4, 1.4, M.skin); g.px(q[0], q[1], { em: "#ffffff" }); glow(c, q[0], q[1], 2, "#5af0ff", 0.5, 8); }
    skull(c, M.skin);
    cap(c, M.hair, -0.16);
    face(c, { skin: M.skin, iris: "#5a2af0", light: "#7afcff", white: "#1c1040", brow: "#3a6ac8", glow: "#7a5aff" });
    const mk = c.hp(1.6, -2.8); g.px(mk[0], mk[1], { em: "#ffffff" }); g.px(mk[0], mk[1] + 1, { em: "#5af0ff" });
    fringe(c, M.hair, [[5, -5, 7.8, 1, 1.4], [-1.2, -5, -3.2, -0.6, 1.5], [-5, -2.4, -5.2, 5, 1.7]]);
  },
  // Awakened: a small system of her own. A tilted disc of light and three planets, half of it passing in front.
  wake: (c) => orbit(c, false),
  wakeFront: (c) => orbit(c, true),
};

// Three skulls on a slanted orbit; the front half is drawn over the figure, the back half behind it.
function skulls(c: Ctx, front: boolean) {
  const { g, p, C, look } = c, [c0, c1, c2] = look!.cols;
  if (front) g.begin(8);
  for (let k = 0; k < 3; k++) {
    const a = ((p.t / 8 + k) / 3) * TAU;
    if (Math.sin(a) > 0 !== front) continue;
    const x = Math.round(C[0] + Math.cos(a) * 19), y = Math.round(C[1] - 3 + Math.sin(a) * 6);
    g.stamp(x - 2, y - 3, [".###.", "#####", "#o#o#", "#####", ".#.#."], { "#": { make: true, em: front ? c0 : c1 }, o: { make: true, em: "#10141e" } });
    for (let t = 1; t < 7; t++) { const b = a - t * 0.09; g.px(C[0] + Math.cos(b) * 19, C[1] - 2 + Math.sin(b) * 6, { air: true, em: alpha(t < 3 ? c1 : c2, 0.8 - t * 0.1) }); }
  }
}
function orbit(c: Ctx, front: boolean) {
  const { g, p, C, look } = c, [c0, c1, c2] = look!.cols, at = (a: number, r: number): [number, number] => { const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.26; return [C[0] - 1 + x * 0.95 + y * 0.3, C[1] - 4 - x * 0.3 + y]; };
  if (front) g.begin(8);
  for (let a = front ? 0 : Math.PI; a < (front ? Math.PI : TAU); a += 0.035) for (const [r, col, gap] of [[23, c1, 5], [21, c2, 3], [25, c0, 9]] as [number, string, number][]) if (Math.floor(a * 9 + r) % gap) { const q = at(a, r); g.px(q[0], q[1], { air: true, em: alpha(col, 0.75) }); }
  for (let k = 0; k < 3; k++) { const a = ((p.t / 8 + k) / 3) * TAU; if (Math.sin(a) > 0 !== front) continue; const q = at(a, 23), r = 1.6 + k * 0.5; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 0.4) g.px(q[0] + i, q[1] + j, { make: true, em: i + j < -0.5 ? c0 : i + j < 1.5 ? c1 : c2 }); }
}
