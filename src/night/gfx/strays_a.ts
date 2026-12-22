// Anime Strays, part one: Alley Cat, Ronin, The Don, Smoker.
import { type Hero, tones, panel, seam, band, tri, glow, flame, alpha, TAU } from "./hero";
import { CAT as CAT0 } from "./hero_cat";
import { BEAR as BEAR0 } from "./hero_bear";
import { BUNNY as BUNNY0 } from "./hero_bunny";
import { DEVIL as DEVIL0 } from "./hero_devil";
import { lock, sway, face, skull, cap, fringe, pointEar, coatTails, coatHems, scarf, tail, cuffs } from "./anime";

const SKIN = ["#f2c09a", "#6a2c4c", "#fff2e0"] as const;

// Alley Cat, the gunslinger: a wild ginger mane, cat ears, a long black coat with a red lining, red scarf, revolver.
export const CAT: Hero = {
  ...CAT0,
  build: { leg: 16, torso: 10.4, hip: 4.2, chest: 4.9, arm: 12.4, armR: 1.75, legR: 1.95, hrx: 7, hry: 6.7, neck: 5.5, shW: 4.2, hipW: 2, foot: 3.4 },
  mats: (g) => {
    const m = CAT0.mats(g), coat = g.mat(tones("#3c3654", "#0c081c", "#b8a8e8", 0.82, 0.42)), glove = g.mat(tones("#2c2434", "#08060e", "#a89cc8", 0.8, 0.5), 1), boot = g.mat(tones("#5e3a30", "#160a18", "#f0b890", 0.8, 0.5), 2);
    return { ...m, skin: g.mat(tones(...SKIN, 0.72, 0.5)), hair: g.mat(tones("#f08a2c", "#5a1230", "#ffe8a0", 0.8, 0.6)), coat, arm: coat, top: g.mat(tones("#e8e0d4", "#3a3058", "#ffffff", 0.75, 0.5)), hand: glove, leg: g.mat(tones("#2e2c44", "#0a0818", "#9a98d0", 0.8, 0.42)), shin: boot, shoe: boot, boot, lining: g.mat(tones("#d8303c", "#4a0a2c", "#ff9a80", 0.8, 0.45)), red: g.mat(tones("#e83a40", "#4a0a2c", "#ffb090", 0.78, 0.5)) };
  },
  stance: { ...CAT0.stance, fx: -3.6, gx: 4 },
  back: (c) => {
    const { M } = c;
    tail(c, 9, 2.3, 1.25, 0.9, (i) => (i >= 7 ? M.cream : M.hair), 1.0, 0.27);
    coatTails(c, M.coat, M.lining, { drop: 13, w: 3 });
  },
  torso: (c) => {
    const { g, M, B, N } = c;
    panel(c, M.coat, false, -1.6, 3.4, 0.03, -0.02);
    for (let b = 1; b <= B.torso; b += 0.5) { const q = c.tp(-1.8 + b * 0.03, b), r = c.tp(3.6 - b * 0.02, b); g.px(q[0], q[1], { mat: M.lining, own: true }); g.px(r[0], r[1], { mat: M.lining, own: true }); }
    // crossed belts, cartridges, a gold buckle
    g.begin(3.4);
    band(c, 1.8, M.belt, 1.1, 0.9);
    for (let k = 0; k < 4; k++) { const q = c.tp(-3.2 + k * 1.3, 2.5 - k * 0.3); g.px(q[0], q[1], { mat: M.gold }); }
    const bk = c.tp(1.8, 1.4); g.rect(bk[0] - 1, bk[1] - 1, 3, 2, { mat: M.gold });
    g.begin(3.8); g.limb(N[0] - 3.6, N[1] + 2.4, N[0] - 4.4, N[1] - 1.6, 1.4, 0.8, M.coat);
    coatHems(c, M.coat, 6.5, 2);
    scarf(c, M.red, 2, 7);
    cuffs(c, M.belt, 2.4);
  },
  sleeve: (c, side) => { const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA; g.blob(e[0] + (h[0] - e[0]) * 0.7, e[1] + (h[1] - e[1]) * 0.7, 2.1, 2.1, M.lining); },
  head: (c) => {
    const { g, p, M } = c, w = sway(c);
    // the mane behind the head
    g.begin(4.3);
    for (const [x, y, dx, dy, r] of [[-3, 0, -7, 6, 2.6], [-4, -2, -9, 1, 2.6], [-3, -4, -8, -4, 2.4], [-2, 3, -5, 9.6, 2.2]] as number[][]) lock(c, [[x, y], [x + dx * 0.55 - w * 0.4, y + dy * 0.45], [x + dx - w, y + dy - Math.max(0, w) * 0.8]], r, M.hair);
    g.begin(4.5); pointEar(c, 3.6, -6.4, 1.8, 6.6, M.hair, M.pink, 1.9);
    skull(c, M.skin);
    face(c, { skin: M.skin, iris: "#4aa81e", light: "#c8f04a", brow: "#a84a1c", fang: true });
    // cap of hair, then the fringe over one eye
    cap(c, M.hair);
    fringe(c, M.hair, [[5, -5, 7.4, 0.4, 1.4], [2.4, -5, 3.4, -1.6, 1.7], [-1.4, -4.6, -2.6, -0.8, 1.7], [-5, -2.6, -5, 5.4, 1.7]]);
    lock(c, [[-0.4, -7], [-1.6, -9.4], [-4.4 - w * 0.4, -10]], 1.2, M.hair, 0.3, 6);
    g.begin(6.3); pointEar(c, -4, -6.6, -2, 7, M.hair, M.pink, 2.1);
  },
  // Awakened: a second tail, like the old two-tailed cats of the stories, a fire on each tip.
  wake: (c) => {
    const { M, p, look } = c, L = look!, a = tail(c, 11, 2.5, 1.5, 0.9, (i) => (i >= 8 ? M.cream : M.hair), 1.28, 0.2), b = tail(c, 11, 2.5, 1.5, 0.9, (i) => (i >= 8 ? M.cream : M.hair), 0.86, 0.3);
    for (const q of [a, b]) flame(c, q[q.length - 1][0], q[q.length - 1][1] + 1, 1.9, p.t, L.cols);
  },
};

// Ronin, the blademaster: broad, scarred, dark mane tied high, round bear ears, chest wrapped in bandages under an open
// red haori, one arm bare; the straw kasa hangs on his back.
export const BEAR: Hero = {
  ...BEAR0,
  build: { leg: 15.6, torso: 11.4, hip: 4.9, chest: 6, arm: 13, armR: 2.3, legR: 2.6, hrx: 7, hry: 6.7, neck: 5.5, shW: 5.4, hipW: 2.4, foot: 3.4 },
  mats: (g) => {
    const m = BEAR0.mats(g), skin = g.mat(tones("#d8976a", "#4a1c38", "#ffe2bc", 0.75, 0.5)), robe = g.mat(tones("#d23038", "#3a0830", "#ffb48c", 0.8, 0.5));
    return { ...m, skin, hand: skin, hair: g.mat(tones("#5a3428", "#14081a", "#f0a870", 0.8, 0.5)), robe, arm: robe, fore: skin, top: skin, leg: g.mat(tones("#33344e", "#0c0a1e", "#a0a8e0", 0.8, 0.42)), shoe: g.mat(tones("#3a2a2e", "#0c060e", "#c0a090", 0.8, 0.4)), wrap: g.mat(tones("#f0e6d4", "#4a4068", "#ffffff", 0.72, 0.5)) };
  },
  stance: { ...BEAR0.stance, fx: -4, gx: 4.6 },
  back: (c) => {
    const { g, M, p } = c;
    BEAR0.back!({ ...c, B: c.B });
    coatTails(c, M.robe, M.dark, { drop: 11, w: 3.3 });
    // the kasa on his back
    g.begin(0.9);
    const k = c.tp(-5.6, 8.6); g.blob(k[0], k[1], 2.6, 7.4, M.straw, p.lean + 0.2);
    for (const j of [-4, 0, 4]) g.px(k[0] - 1, k[1] + j, { tone: -0.2 });
  },
  leg: undefined,
  torso: (c) => {
    const { g, M, B } = c;
    // bandages round the ribs, the open haori on both flanks with a white edge
    for (let b = 2.6; b <= 7.4; b += 0.5) for (let a = -8; a <= 8; a += 0.5) { const q = c.tp(a, b); g.px(q[0], q[1], { mat: M.wrap, own: true }); }
    for (const b of [3.4, 5, 6.6]) for (let a = -3; a <= 5; a += 0.5) { const q = c.tp(a, b + a * 0.12); g.px(q[0], q[1], { tone: -0.17, own: true }); }
    seam(c, 1.6, 0, 7.8, B.torso - 0.6, -0.16); for (const a of [-0.6, 3.6]) { const q = c.tp(a, 8); g.px(q[0], q[1], { tone: -0.14, own: true }); g.px(q[0] + 1, q[1], { tone: -0.14, own: true }); }
    panel(c, M.robe, false, -1.6, 4.6, -0.04, 0.02);
    for (let b = 0.6; b <= B.torso + 1; b += 0.5) { const q = c.tp(-1.8 - b * 0.04, b); g.px(q[0], q[1], { mat: M.wrap, own: true }); }
    g.begin(3.4);
    band(c, 2, M.obi, 1.7, 0.3);
    const k = c.tp(1.8, 1.9); g.rect(k[0] - 1, k[1] - 1, 3, 2, { mat: M.gold }); g.px(k[0] - 1, k[1] + 2, { mat: M.gold }); g.px(k[0] + 2, k[1] + 1, { mat: M.gold }); g.px(k[0] + 2, k[1] + 2, { mat: M.gold });
    // hakama: wide trouser legs down to the shin
    for (const s of [1, 0]) { const h = s ? c.LB : c.LA, kn = s ? c.KB : c.KA, a = s ? c.FB : c.FA; g.begin(s ? 1.8 : 2.6); g.limb(h[0], h[1], kn[0], kn[1], 2.9, 3.3, M.leg, 0.85); g.limb(kn[0], kn[1], kn[0] + (a[0] - kn[0]) * 0.55, kn[1] + (a[1] - kn[1]) * 0.55, 3.3, 3.5, M.leg, 0.85); g.px(kn[0], kn[1] + 1, { tone: -0.16 }); g.px(kn[0], kn[1] + 2, { tone: -0.16 }); }
    coatHems(c, M.robe, 6.5, 2.5, false);
  },
  sleeve: (c, side) => {
    const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA;
    g.blob(e[0] + (h[0] - e[0]) * 0.18, e[1] + (h[1] - e[1]) * 0.18 + 1, 3.1, 3.1, M.robe);
    for (const t of [0.6, 0.78]) g.blob(e[0] + (h[0] - e[0]) * t, e[1] + (h[1] - e[1]) * t, 2.2, 2.2, M.wrap);
  },
  head: (c) => {
    const { g, p, M } = c, w = sway(c);
    // the high tail of hair whips behind him
    g.begin(4.2);
    for (const [dx, dy, r] of [[-11, 3, 2.6], [-9.4, 8, 2.2], [-12, -1.4, 1.8]]) lock(c, [[-4, -5.6], [-4 + dx * 0.5 - w * 0.5, -5.6 + dy * 0.3], [-4 + dx - w, -5.6 + dy - Math.max(0, w)]], r, M.hair);
    g.begin(4.5); const fe = c.hp(4.4, -5.8); g.blob(fe[0], fe[1], 2, 2, M.hair);
    skull(c, M.skin);
    face(c, { skin: M.skin, iris: "#b8701e", light: "#ffc45a", brow: "#2a1420" });
    // the scar across the near eye, stubble on the jaw
    for (const [x, y] of [[-2.8, -3.4], [-2.2, -2.4], [-0.6, 3], [0, 4]]) { const q = c.hp(x, y); g.px(q[0], q[1], { em: "#a83a3a" }); }
    for (const [x, y] of [[-1.6, 5], [0, 5.8], [3.6, 5.8]]) { const q = c.hp(x, y); g.px(q[0], q[1], { tone: -0.16 }); }
    cap(c, M.hair);
    fringe(c, M.hair, [[5, -5, 7.6, -0.4, 1.4], [2.4, -5.2, 4.6, -1.6, 1.4], [-1.6, -5, -3.2, -1.2, 1.5], [-5, -2, -5, 4.6, 1.8]]);
    const tie = c.hp(-4.6, -6); g.begin(6); g.blob(tie[0], tie[1], 1.7, 1.7, M.robe);
    g.begin(6.2); const ne = c.hp(-2.2, -7.4); g.blob(ne[0], ne[1], 2.4, 2.3, M.hair); g.blob(ne[0] + 0.2, ne[1] + 0.4, 1.2, 1.2, M.tan);
  },
  // Awakened: two spirit blades stand in the air behind him.
  wake: (c) => {
    const { g, p, look } = c, [c0, c1, c2] = look!.cols;
    for (const [x, y, a] of [[-15, 1, -1.9], [-8, -7, -1.72]]) {
      const ox = c.C[0] + x, oy = c.C[1] + y + Math.sin((p.t / 8) * TAU + x) * 1.2, dx = Math.cos(a), dy = Math.sin(a);
      for (let k = -4; k < 21; k++) for (let s = -1; s <= 1; s++) { if (k > 17 && s) continue; if (k === 0 ? false : k < 0 && s) continue; g.px(ox + dx * k - dy * s, oy + dy * k + dx * s, { air: true, em: k < 0 ? c2 : k === 0 ? c0 : s ? alpha(c1, 0.7) : c0 }); }
      for (let s = -3; s <= 3; s++) g.px(ox - dy * s, oy + dx * s, { air: true, em: c1 });
    }
  },
};

// The Don: long white hair, rabbit ears, a violet suit with the coat thrown over the shoulders, cigar, gold - and the duck.
export const BUNNY: Hero = {
  ...BUNNY0,
  build: { leg: 16.2, torso: 10.6, hip: 4.1, chest: 4.9, arm: 12.2, armR: 1.75, legR: 1.9, hrx: 6.9, hry: 6.7, neck: 5.5, shW: 4.4, hipW: 1.9, foot: 3.6 },
  mats: (g) => {
    const m = BUNNY0.mats(g), suit = g.mat(tones("#5a3f94", "#120a30", "#ccb4ff", 0.8, 0.45));
    return { ...m, suit, top: suit, arm: suit, hips: suit, leg: suit, coat: g.mat(tones("#2c2340", "#08061a", "#a08ce0", 0.82, 0.42)), skin: g.mat(tones("#f6d4c4", "#6a3464", "#fffaf4", 0.7, 0.5)), hair: g.mat(tones("#f0ecfa", "#5a4a9a", "#ffffff", 0.66, 0.6)), hand: g.mat(tones("#2a2234", "#08060e", "#b0a0d8", 0.8, 0.5), 1) };
  },
  stance: { ...BUNNY0.stance, fx: -3, gx: 4 },
  back: (c) => coatTails(c, c.M.coat, c.M.shirt, { drop: 21, w: 3.5, from: 9 }),
  torso: (c) => {
    const { g, M, B } = c;
    panel(c, M.shirt, true, 1.6, 1.6, -0.24, 0.24, 4.4);
    for (let b = 4.4; b <= B.torso + 0.6; b += 0.5) for (const s of [-1, 1]) { const q = c.tp(1.6 + s * ((b - 4.4) * 0.26 + 0.6), b); g.px(q[0], q[1], { tone: 0.22, own: true }); }
    for (const a of [-3, 4]) seam(c, a, 0, 0.6, B.torso - 1, 0.14);
    for (const [a, b] of [[0.2, 8.4], [0.9, 7.3], [1.8, 6.9], [2.6, 7.4], [3.2, 8.4], [1.6, 3.4], [1.6, 1.8]]) { const q = c.tp(a, b); g.px(q[0], q[1], { mat: M.gold }); }
    // the coat hangs from the shoulders like a cape, gold at the clasp
    g.begin(3.9);
    const l = c.tp(-4.6, B.torso - 0.4), l1 = c.tp(-5.4, 2), r = c.tp(5.2, B.torso - 0.8), r1 = c.tp(6, 3.6);
    g.limb(l[0], l[1], l1[0] - Math.max(0, c.p.cloth), l1[1], 2.5, 2.2, M.coat); g.limb(r[0], r[1], r1[0], r1[1], 1.6, 1.3, M.coat);
    for (const k of [-1, 0, 1]) g.px(l[0] + k * 1.3, l[1] - 1.6 + Math.abs(k) * 0.6, { mat: M.gold });
  },
  sleeve: (c, side) => { const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA; g.blob(e[0] + (h[0] - e[0]) * 0.74, e[1] + (h[1] - e[1]) * 0.74, 2, 2, M.hair); if (!side) g.px(e[0] + (h[0] - e[0]) * 0.74, e[1] + (h[1] - e[1]) * 0.74, { mat: M.gold }); },
  head: (c) => {
    const { g, p, M } = c, w = sway(c);
    g.begin(4.2);
    for (const [dx, dy, r] of [[-5, 13, 2.8], [-8, 8, 2.4], [-2.4, 15, 2.2]]) lock(c, [[-3, -1.6], [-3 + dx * 0.7 - w * 0.4, -1.6 + dy * 0.45], [-3 + dx - w, -1.6 + dy - Math.max(0, w) * 1.4]], r, M.hair);
    // tall ears: the far one straight, the near one folded at the tip
    lock(c, [[2.8, -7], [3.8, -12], [4.6 + p.ear * 0.6, -18]], 2, M.hair, 1.1, 4.4); const f0 = c.hp(3.2, -9), f1 = c.hp(4.4 + p.ear * 0.6, -16); g.line(f0[0], f0[1], f1[0], f1[1], { mat: M.pink });
    skull(c, M.skin);
    cap(c, M.hair, -0.14);
    face(c, { skin: M.skin, iris: "#c81e4a", light: "#ff8aa8", brow: "#8a7ab8", half: true });
    fringe(c, M.hair, [[5, -5, 7.6, 1.6, 1.4], [1.8, -5.4, 3.6, -1.4, 1.5], [-1.2, -5, -3.4, -0.6, 1.6], [-5, -2.4, -4.8, 6.6, 1.7]]);
    const c0 = c.hp(4.6, 4.8), c1 = c.hp(9.4, 5.6);
    g.begin(6); g.limb(c0[0], c0[1], c1[0], c1[1], 0.8, 0.8, M.cigar); g.px(c1[0] + 1, c1[1], { make: true, em: "#ff8a2a" }); g.px(c1[0], c1[1], { em: "#ffd27a" }); glow(c, c1[0] + 1, c1[1], 2, "#ff8a3a", 0.5);
    for (let k = 0; k < 6; k++) g.px(c1[0] + 1 + Math.sin(p.t * 0.9 + k * 1.1) * (0.6 + k * 0.4), c1[1] - 2 - k * 2.1, { air: true, em: alpha("#e8e2f4", 0.45 - k * 0.06) });
    lock(c, [[-3.4, -7], [-5, -13.4], [-10 - p.ear * 1.2, -14 - Math.max(0, p.ear) * 2]], 2.2, M.hair, 1, 6.2); const n0 = c.hp(-3.8, -9), n1 = c.hp(-4.8, -13); g.line(n0[0], n0[1], n1[0], n1[1], { mat: M.pink });
  },
  // Awakened: the crown. Gold, five points, hovering between the ears.
  wakeFront: (c) => {
    const { g, p, M, look } = c, q = c.hp(-0.4, -10.4 + Math.sin((p.t / 8) * TAU) * 0.7), x = Math.round(q[0]), y = Math.round(q[1]);
    g.begin(8);
    for (let k = -5; k <= 5; k++) for (let j = 0; j < 3 + (k % 2 ? 0 : 2 + (k === 0 ? 1 : 0)); j++) g.px(x + k, y - j, { make: true, mat: M.gold });
    for (const k of [-3, 0, 3]) g.px(x + k, y - 1, { em: look!.cols[1] });
    for (const k of [-4, -2, 0, 2, 4]) g.px(x + k, y - (k ? 5 : 6), { make: true, em: look!.cols[0] });
    glow(c, x, y - 2, 6, look!.cols[1], 0.4, 9);
  },
};

// Smoker, the hellfire mage: coal-black hair that burns at the tips, horns, a long torn coat, ember cracks up the arm.
export const DEVIL: Hero = {
  ...DEVIL0,
  build: { leg: 16.2, torso: 10.6, hip: 4.1, chest: 4.9, arm: 12.4, armR: 1.75, legR: 1.9, hrx: 6.9, hry: 6.7, neck: 5.5, shW: 4.3, hipW: 1.9, foot: 3.6 },
  mats: (g) => {
    const m = DEVIL0.mats(g), coat = g.mat(tones("#38283e", "#0a0614", "#d08a90", 0.82, 0.42)), burnt = g.mat(tones("#5a2430", "#14040e", "#ff9a5a", 0.8, 0.5));
    return { ...m, skin: g.mat(tones("#e8b49c", "#5a1c40", "#fff0dc", 0.72, 0.5)), coat, arm: coat, fore: burnt, hand: burnt, top: g.mat(tones("#241c2a", "#06040a", "#8a7a98", 0.8, 0.4)), hair: g.mat(tones("#2c2434", "#06040c", "#a890c0", 0.8, 0.5)), ember: g.mat(tones("#ff6a24", "#9a1420", "#ffe08a", 0.7, 0.6)), tailm: m.skin, lining: g.mat(tones("#e0421e", "#5a0a20", "#ffc05a", 0.8, 0.5)), shoe: g.mat(tones("#2c2228", "#08040a", "#c09a98", 0.8, 0.5), 2) };
  },
  stance: { ...DEVIL0.stance, fx: -3.6, gx: 4.2 },
  back: (c) => { DEVIL0.back!({ ...c, M: { ...c.M, skin: c.M.tailm } }); coatTails(c, c.M.coat, c.M.lining, { drop: 13.5, w: 2.8, n: 4 }); },
  torso: (c) => {
    const { g, p, M, B, N } = c;
    panel(c, M.skin, true, 1.7, 1.7, -0.22, 0.22, 5);
    panel(c, M.coat, false, -1.4, 3.8, 0.02, 0);
    const s = c.tp(1.6, 7), k = 0.75 + 0.25 * Math.sin(p.t * 1.3);
    for (const [dx, dy] of [[0, -2], [-1, 0], [1, 0], [0, 1], [0, 0], [0, 2]]) g.px(s[0] + dx, s[1] + dy, { em: dx || dy === 2 || dy === -2 ? "#ff7a2a" : "#ffe08a", own: true });
    glow(c, s[0], s[1], 3, "#ff7a2a", 0.4 * k, 6);
    g.begin(3.4); band(c, 1.8, M.red, 1.1, 0.7); const bk = c.tp(1.6, 1.5); g.px(bk[0], bk[1], { mat: M.horn }); g.px(bk[0] + 1, bk[1], { mat: M.horn });
    coatHems(c, M.coat, 8, 2);
    // a high torn collar
    g.begin(4.1); tri(c, [N[0] - 5, N[1] + 3], [N[0] - 1, N[1] + 2], [N[0] - 6.4, N[1] - 3.6], M.coat, 0.9); tri(c, [N[0] + 2.4, N[1] + 2.6], [N[0] + 5.6, N[1] + 2.4], [N[0] + 6, N[1] - 1.6], M.coat, 0.9);
  },
  sleeve: (c, side) => {
    // the forearm is burnt black; the fire shows through the cracks
    const { g, M, p } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA;
    g.blob(e[0], e[1], 2.2, 2.2, M.coat);
    for (let k = 0; k < 5; k++) { const t = 0.35 + k * 0.14; g.px(e[0] + (h[0] - e[0]) * t + (k % 2 ? 0.8 : -0.4), e[1] + (h[1] - e[1]) * t, { em: (k + (p.t >> 1)) % 3 ? "#ff7a2a" : "#ffd25c" }); }
  },
  head: (c) => {
    const { g, p, M } = c, w = sway(c);
    // spikes straight back and up, each one glowing at the end
    g.begin(4.3);
    for (const [x, y, dx, dy, r] of [[-3, -1, -9, 2, 2.4], [-3, -3.4, -10, -3, 2.4], [-2, -5, -8, -7.4, 2.2], [-3, 1, -6, 6.4, 2]] as number[][]) { lock(c, [[x, y], [x + dx * 0.6 - w * 0.4, y + dy * 0.55]], r, M.hair, 1.1); lock(c, [[x + dx * 0.6 - w * 0.4, y + dy * 0.55], [x + dx - w, y + dy]], 1.1, M.ember); }
    lock(c, [[3.6, -5.6], [6.2, -9.4], [4.8, -14]], 1.7, M.horn, 0.4, 4.6);
    skull(c, M.skin);
    cap(c, M.hair, 0.22);
    face(c, { skin: M.skin, iris: "#ff7a1a", light: "#ffe27a", brow: "#1a1020", fang: true, glow: "#ff8a2a", white: "#ffd8b0" });
    for (const [x, y] of [[-3, 3], [-3, 4], [-2.4, 5]]) { const q = c.hp(x, y); g.px(q[0], q[1], { em: "#ff7a2a" }); }
    fringe(c, M.hair, [[4.8, -5, 7.4, -0.6, 1.4], [2, -5.2, 3.4, -1.6, 1.5], [-1.4, -5, -2.4, -1, 1.6], [-5, -2.4, -5.4, 4.4, 1.7]]);
    lock(c, [[0, -7.4], [-1, -10], [-4 - w * 0.4, -12.4]], 1.8, M.hair, 0.8, 6); lock(c, [[-3.4, -11.8], [-6 - w * 0.4, -13.6]], 0.9, M.ember, 0.3);
    lock(c, [[-3.4, -6.4], [-7, -10.4], [-5.6, -15.4]], 1.9, M.horn, 0.4, 6.3);
  },
  // Awakened: wings of open fire.
  wake: (c) => {
    const { p, look } = c, r = c.tp(-2, 8), L = look!;
    for (const [dx, dy, s] of [[-7, -9, 3.6], [-12, -8, 3.9], [-16.5, -4.6, 3.4], [-19, 1, 2.6], [9, -11, 3], [13.5, -7, 2.6]]) { c.g.begin(0.4); flame(c, r[0] + dx, r[1] + dy + 6, s, p.t * (TAU / 8) * 1.2 + dx, L.cols, dx < 0 ? -0.32 : 0.32, 0.4); }
  },
};
